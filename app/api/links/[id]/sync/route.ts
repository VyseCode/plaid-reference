import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Link } from "@/models/Link";
import { Account } from "@/models/Account";
import { Transaction } from "@/models/Transaction";
import { CategoryRule } from "@/models/CategoryRule";
import { Recurring } from "@/models/Recurring";
import { getBankAdapter } from "@/lib/bank-adapter";
import { handleAdapterError } from "@/lib/adapter-response";
import { categoryForMerchant, detectRecurring } from "@/lib/finance";

const paramsSchema = z.object({
  id: z.string().min(1),
});

export async function POST(
  _request: Request,
  context: RouteContext<"/api/links/[id]/sync">,
) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = paramsSchema.parse(await context.params);
    await connectDB();

    const link = await Link.findOne({ _id: id, user: session.userId })
      .select("+accessToken institutionSlug status lastSyncedAt linkedAt")
      .lean();
    if (!link) return fail("Link not found", 404);
    if (link.status === "unlinked") {
      return fail("This institution has been unlinked", 409);
    }
    if (link.status === "needs_reconnect") {
      return fail("Reconnect this institution before syncing", 409);
    }

    const [accounts, rules] = await Promise.all([
      Account.find({ user: session.userId, link: id, status: "active" })
        .select("externalId institutionSlug name type mask balance availableBalance currency")
        .limit(20)
        .lean(),
      CategoryRule.find({ user: session.userId, enabled: true })
        .select("keyword category priority")
        .limit(100)
        .lean(),
    ]);

    const adapter = getBankAdapter();
    const tokenInput = {
      accessToken: link.accessToken,
      userId: session.userId,
      institutionSlug: link.institutionSlug,
    };
    const adapterAccounts = await adapter.fetchAccounts(tokenInput);
    const byExternalId = new Map(
      adapterAccounts.map((account) => [account.externalId, account]),
    );

    const now = new Date();
    const fallback = new Date(now.getTime() - 180 * 86400000);
    const since = link.lastSyncedAt
      ? new Date(Math.max(fallback.getTime(), link.lastSyncedAt.getTime() - 86400000))
      : fallback;

    const operations: Parameters<typeof Transaction.bulkWrite>[0] = [];
    for (const account of accounts) {
      const adapterAccount = byExternalId.get(account.externalId);
      if (!adapterAccount) continue;
      const rows = await adapter.fetchTransactions({
        ...tokenInput,
        account: adapterAccount,
        since,
        until: now,
      });
      for (const row of rows) {
        operations.push({
          updateOne: {
            filter: { user: session.userId, providerTxnId: row.providerTxnId },
            update: {
              $set: { pending: row.pending },
              $setOnInsert: {
                user: session.userId,
                account: account._id,
                link: link._id,
                providerTxnId: row.providerTxnId,
                merchant: row.merchant,
                amount: row.amount,
                date: new Date(row.date),
                category: categoryForMerchant(row.merchant, rules),
                categorySource: "rule",
                currency: row.currency,
              },
            },
            upsert: true,
          },
        });
      }
    }

    const result = operations.length
      ? await Transaction.bulkWrite(operations, { ordered: false })
      : { upsertedCount: 0 };

    await Promise.all(
      adapterAccounts.map((account) =>
        Account.updateOne(
          { user: session.userId, externalId: account.externalId, status: "active" },
          {
            $set: {
              balance: account.balance,
              availableBalance: account.availableBalance,
              lastSyncedAt: now,
            },
          },
        ),
      ),
    );
    await Link.updateOne(
      { _id: id, user: session.userId },
      { $inc: { syncCount: 1 }, $set: { lastSyncedAt: now } },
    );

    const history = await Transaction.find({
      user: session.userId,
      pending: false,
    })
      .select("merchant amount date category account")
      .limit(5000)
      .lean();
    const candidates = detectRecurring(
      history.map((row) => ({
        merchant: row.merchant,
        amount: row.amount,
        date: row.date,
        category: row.category,
        account: row.account.toString(),
      })),
    );
    if (candidates.length) {
      await Recurring.bulkWrite(
        candidates.map((candidate) => ({
          updateOne: {
            filter: {
              user: session.userId,
              merchant: candidate.merchant,
              frequency: candidate.frequency,
            },
            update: { $set: candidate },
            upsert: true,
          },
        })),
        { ordered: false },
      );
    }

    return ok({
      added: result.upsertedCount,
      skipped: operations.length - result.upsertedCount,
      accountsSynced: accounts.length,
      recurringDetected: candidates.length,
      lastSyncedAt: now.toISOString(),
    });
  } catch (error) {
    return handleAdapterError(error);
  }
}
