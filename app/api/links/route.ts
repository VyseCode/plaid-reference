import { z } from "zod";
import { getSession } from "@/lib/auth";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { Institution } from "@/models/Institution";
import { Link } from "@/models/Link";
import { Account } from "@/models/Account";
import { Transaction } from "@/models/Transaction";
import { getBankAdapter } from "@/lib/bank-adapter";
import { handleAdapterError } from "@/lib/adapter-response";
import { getLinkDTO, listLinks } from "@/lib/queries";
import { categoryForMerchant } from "@/lib/finance";
import { CategoryRule } from "@/models/CategoryRule";

const linkSchema = z.object({
  institutionSlug: z.string().trim().min(1, "Choose an institution"),
  credentials: z.object({
    username: z.string().min(1, "Enter the simulated username"),
    password: z.string().min(1, "Enter the simulated password"),
  }),
});

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    await connectDB();
    return ok({ links: await listLinks(session.userId) });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = linkSchema.parse(await readJson(request));
    await connectDB();

    const institution = await Institution.findOne({ slug: body.institutionSlug })
      .select("slug name")
      .lean();
    if (!institution) return fail("Institution not found", 404);

    const existing = await Link.findOne({
      user: session.userId,
      institutionSlug: body.institutionSlug,
    })
      .select("status")
      .lean();
    if (existing && existing.status !== "unlinked") {
      return fail("This institution is already linked to your account", 409);
    }

    const adapter = getBankAdapter();
    const authenticated = await adapter.authenticate({
      institutionSlug: body.institutionSlug,
      userId: session.userId,
      credentials: body.credentials,
    });

    const rules = await CategoryRule.find({ user: session.userId, enabled: true })
      .select("keyword category priority")
      .limit(100)
      .lean();

    const link = await Link.findOneAndUpdate(
      { user: session.userId, institutionSlug: body.institutionSlug },
      {
        $set: {
          institutionName: institution.name,
          accessToken: authenticated.accessToken,
          status: "active",
          linkedAt: new Date(),
          lastSyncedAt: null,
          syncCount: 0,
        },
      },
      { returnDocument: "after", upsert: true, setDefaultsOnInsert: true },
    );
    if (!link) return fail("Unable to create the link", 500);

    const operations = authenticated.accounts.map((account) => ({
      updateOne: {
        filter: { user: session.userId, externalId: account.externalId },
        update: {
          $set: {
            link: link._id,
            institutionSlug: body.institutionSlug,
            institutionName: institution.name,
            name: account.name,
            type: account.type,
            mask: account.mask,
            balance: account.balance,
            availableBalance: account.availableBalance,
            currency: account.currency,
            status: "active",
            lastSyncedAt: null,
          },
          $setOnInsert: { user: session.userId, externalId: account.externalId },
        },
        upsert: true,
      },
    }));
    if (operations.length) await Account.bulkWrite(operations, { ordered: false });

    const now = new Date();
    const since = new Date(now.getTime() - 180 * 86400000);
    const accounts = await Account.find({ link: link._id, status: "active" })
      .select("externalId institutionSlug institutionName name type mask balance availableBalance currency")
      .limit(20)
      .lean();
    const txnOperations = [];
    for (const account of accounts) {
      const adapterAccount = authenticated.accounts.find(
        (item) => item.externalId === account.externalId,
      );
      if (!adapterAccount) continue;
      const rows = await adapter.fetchTransactions({
        accessToken: authenticated.accessToken,
        userId: session.userId,
        institutionSlug: body.institutionSlug,
        account: adapterAccount,
        since,
        until: now,
      });
      for (const row of rows) {
        txnOperations.push({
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
    if (txnOperations.length) {
      await Transaction.bulkWrite(txnOperations, { ordered: false });
    }

    return ok({ link: await getLinkDTO(session.userId, link._id.toString()) }, 201);
  } catch (error) {
    return handleAdapterError(error);
  }
}
