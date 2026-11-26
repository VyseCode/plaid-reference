import { Types } from "mongoose";
import { Institution } from "@/models/Institution";
import { Link } from "@/models/Link";
import { Account } from "@/models/Account";
import { Transaction } from "@/models/Transaction";
import { Budget } from "@/models/Budget";
import { CategoryRule } from "@/models/CategoryRule";
import { Recurring } from "@/models/Recurring";
import { monthBounds } from "@/lib/finance";
import type {
  AccountDTO,
  BudgetDTO,
  InsightsDTO,
  InstitutionDTO,
  LinkDTO,
  Paginated,
  RecurringDTO,
  RuleDTO,
  TransactionDTO,
} from "@/lib/types";

type LeanInstitution = {
  _id: Types.ObjectId;
  slug: string;
  name: string;
  type: string;
  country: string;
  initials: string;
  primaryColor: string;
  capabilities: string[];
};

type LeanLink = {
  _id: Types.ObjectId;
  institutionSlug: string;
  institutionName: string;
  status: "active" | "needs_reconnect" | "unlinked";
  linkedAt: Date;
  lastSyncedAt: Date | null;
  syncCount: number;
};

type LeanAccount = {
  _id: Types.ObjectId;
  externalId: string;
  institutionSlug: string;
  institutionName: string;
  name: string;
  type: string;
  mask: string;
  balance: number;
  availableBalance: number;
  currency: string;
  status: "active" | "unlinked";
  lastSyncedAt: Date | null;
};

type LeanTransaction = {
  _id: Types.ObjectId;
  merchant: string;
  amount: number;
  date: Date;
  pending: boolean;
  category: string;
  categorySource: "rule" | "user";
  account: Types.ObjectId;
};

type LeanBudget = {
  _id: Types.ObjectId;
  category: string;
  month: string;
  limitCents: number;
  alertThreshold: number;
};

type LeanRule = {
  _id: Types.ObjectId;
  keyword: string;
  category: string;
  priority: number;
  enabled: boolean;
};

type LeanRecurring = {
  _id: Types.ObjectId;
  merchant: string;
  category: string;
  amountCents: number;
  frequency: string;
  dayOfMonth: number;
  occurrences: number;
  lastDate: Date;
  nextDate: Date;
};

function oid(id: string): Types.ObjectId | null {
  return Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : null;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function pageInfo(page: number, limit: number, total: number) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasMore: page < totalPages,
  };
}

function institutionDTO(doc: LeanInstitution): InstitutionDTO {
  return {
    slug: doc.slug,
    name: doc.name,
    type: doc.type,
    country: doc.country,
    initials: doc.initials,
    primaryColor: doc.primaryColor,
    capabilities: doc.capabilities ?? [],
  };
}

export async function listInstitutions(options: {
  q?: string;
  type?: string;
  page: number;
  limit: number;
}): Promise<Paginated<InstitutionDTO>> {
  const filter: Record<string, unknown> = {};
  if (options.type) filter.type = options.type;
  if (options.q) {
    filter.name = new RegExp(`^${escapeRegex(options.q.trim())}`, "i");
  }
  const [docs, total] = await Promise.all([
    Institution.find(filter)
      .select("slug name type country initials primaryColor capabilities")
      .sort({ name: 1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean() as unknown as Promise<LeanInstitution[]>,
    Institution.countDocuments(filter),
  ]);
  return {
    items: docs.map(institutionDTO),
    page: pageInfo(options.page, options.limit, total),
  };
}

export async function getInstitution(slug: string): Promise<InstitutionDTO | null> {
  const doc = (await Institution.findOne({ slug })
    .select("slug name type country initials primaryColor capabilities")
    .lean()) as unknown as LeanInstitution | null;
  return doc ? institutionDTO(doc) : null;
}

export async function institutionMap(
  slugs: string[],
): Promise<Map<string, LeanInstitution>> {
  const unique = [...new Set(slugs)];
  if (unique.length === 0) return new Map();
  const docs = (await Institution.find({ slug: { $in: unique } })
    .select("slug name initials primaryColor")
    .lean()) as unknown as LeanInstitution[];
  return new Map(docs.map((doc) => [doc.slug, doc]));
}

export async function listLinks(userId: string): Promise<LinkDTO[]> {
  const objectId = oid(userId);
  if (!objectId) return [];
  const [docs, counts] = await Promise.all([
    Link.find({ user: objectId, status: { $ne: "unlinked" } })
      .select("institutionSlug institutionName status linkedAt lastSyncedAt syncCount")
      .sort({ linkedAt: -1 })
      .limit(100)
      .lean() as unknown as Promise<LeanLink[]>,
    Account.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { user: objectId, status: "active" } },
      { $group: { _id: "$link", count: { $sum: 1 } } },
    ]),
  ]);
  const countMap = new Map(counts.map((row) => [row._id.toString(), row.count]));
  return docs.map((doc) => ({
    id: doc._id.toString(),
    institutionSlug: doc.institutionSlug,
    institutionName: doc.institutionName,
    status: doc.status,
    linkedAt: doc.linkedAt.toISOString(),
    lastSyncedAt: doc.lastSyncedAt ? doc.lastSyncedAt.toISOString() : null,
    syncCount: doc.syncCount ?? 0,
    accountCount: countMap.get(doc._id.toString()) ?? 0,
  }));
}

export async function getLink(userId: string, linkId: string) {
  const objectId = oid(userId);
  const linkObjectId = oid(linkId);
  if (!objectId || !linkObjectId) return null;
  return Link.findOne({ _id: linkObjectId, user: objectId })
    .select("institutionSlug institutionName status linkedAt lastSyncedAt syncCount")
    .lean();
}

export async function getLinkDTO(
  userId: string,
  linkId: string,
): Promise<LinkDTO | null> {
  const doc = await getLink(userId, linkId);
  if (!doc) return null;
  const accountCount = await Account.countDocuments({
    user: new Types.ObjectId(userId),
    link: doc._id,
    status: "active",
  });
  return {
    id: doc._id.toString(),
    institutionSlug: doc.institutionSlug,
    institutionName: doc.institutionName,
    status: doc.status,
    linkedAt: doc.linkedAt.toISOString(),
    lastSyncedAt: doc.lastSyncedAt ? doc.lastSyncedAt.toISOString() : null,
    syncCount: doc.syncCount ?? 0,
    accountCount,
  };
}

export async function listAccounts(
  userId: string,
  options: {
    q?: string;
    type?: string;
    status?: string;
    page: number;
    limit: number;
  },
): Promise<Paginated<AccountDTO>> {
  const objectId = oid(userId);
  if (!objectId) {
    return { items: [], page: pageInfo(options.page, options.limit, 0) };
  }
  const filter: Record<string, unknown> = { user: objectId };
  if (options.type) filter.type = options.type;
  if (options.status) filter.status = options.status;
  if (options.q) {
    filter.name = new RegExp(`^${escapeRegex(options.q.trim())}`, "i");
  }
  const [docs, total] = await Promise.all([
    Account.find(filter)
      .select(
        "institutionSlug institutionName name type mask balance availableBalance currency status lastSyncedAt",
      )
      .sort({ createdAt: -1, _id: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean() as unknown as Promise<LeanAccount[]>,
    Account.countDocuments(filter),
  ]);
  const institutions = await institutionMap(
    docs.map((doc) => doc.institutionSlug),
  );
  return {
    items: docs.map((doc): AccountDTO => {
      const institution = institutions.get(doc.institutionSlug);
      return {
        id: (doc as LeanAccount & { _id: Types.ObjectId })._id.toString(),
        name: doc.name,
        type: doc.type,
        mask: doc.mask,
        balance: doc.balance,
        availableBalance: doc.availableBalance,
        currency: doc.currency,
        status: doc.status,
        institutionName: doc.institutionName,
        institutionSlug: doc.institutionSlug,
        institutionColor: institution?.primaryColor ?? "#6f8f7d",
        initials: institution?.initials ?? "??",
        lastSyncedAt: doc.lastSyncedAt ? doc.lastSyncedAt.toISOString() : null,
      };
    }),
    page: pageInfo(options.page, options.limit, total),
  };
}

export async function getAccount(
  userId: string,
  accountId: string,
): Promise<AccountDTO | null> {
  const objectId = oid(userId);
  const accountObjectId = oid(accountId);
  if (!objectId || !accountObjectId) return null;
  const doc = (await Account.findOne({ _id: accountObjectId, user: objectId })
    .select(
      "institutionSlug institutionName name type mask balance availableBalance currency status lastSyncedAt",
    )
    .lean()) as unknown as (LeanAccount & { _id: Types.ObjectId }) | null;
  if (!doc) return null;
  const institutions = await institutionMap([doc.institutionSlug]);
  const institution = institutions.get(doc.institutionSlug);
  return {
    id: doc._id.toString(),
    name: doc.name,
    type: doc.type,
    mask: doc.mask,
    balance: doc.balance,
    availableBalance: doc.availableBalance,
    currency: doc.currency,
    status: doc.status,
    institutionName: doc.institutionName,
    institutionSlug: doc.institutionSlug,
    institutionColor: institution?.primaryColor ?? "#6f8f7d",
    initials: institution?.initials ?? "??",
    lastSyncedAt: doc.lastSyncedAt ? doc.lastSyncedAt.toISOString() : null,
  };
}

async function transactionDTOs(docs: LeanTransaction[]): Promise<TransactionDTO[]> {
  const accounts = (await Account.find({
    _id: { $in: docs.map((doc) => doc.account) },
  })
    .select("name mask institutionName")
    .lean()) as unknown as Array<{
    _id: Types.ObjectId;
    name: string;
    mask: string;
    institutionName: string;
  }>;
  const map = new Map(accounts.map((account) => [account._id.toString(), account]));
  return docs.map((doc): TransactionDTO => {
    const account = map.get(doc.account.toString());
    return {
      id: (doc as LeanTransaction & { _id: Types.ObjectId })._id.toString(),
      merchant: doc.merchant,
      amount: doc.amount,
      date: doc.date.toISOString(),
      pending: doc.pending,
      category: doc.category,
      categorySource: doc.categorySource,
      accountId: doc.account.toString(),
      accountName: account?.name ?? "Closed account",
      accountMask: account?.mask ?? "----",
      institutionName: account?.institutionName ?? "Unknown institution",
    };
  });
}

export async function listTransactions(
  userId: string,
  options: {
    q?: string;
    accountId?: string;
    category?: string;
    status?: string;
    from?: string;
    to?: string;
    sort?: string;
    page: number;
    limit: number;
  },
): Promise<Paginated<TransactionDTO>> {
  const objectId = oid(userId);
  if (!objectId) {
    return { items: [], page: pageInfo(options.page, options.limit, 0) };
  }
  const filter: Record<string, unknown> = { user: objectId };
  const accountObjectId = options.accountId ? oid(options.accountId) : null;
  if (accountObjectId) filter.account = accountObjectId;
  if (options.category) filter.category = options.category;
  if (options.status === "pending" || options.status === "posted") {
    filter.pending = options.status === "pending";
  }
  if (options.from || options.to) {
    const dateFilter: Record<string, Date> = {};
    if (options.from && !Number.isNaN(Date.parse(options.from))) {
      dateFilter.$gte = new Date(options.from);
    }
    if (options.to && !Number.isNaN(Date.parse(options.to))) {
      dateFilter.$lt = new Date(Date.parse(options.to) + 86400000);
    }
    if (Object.keys(dateFilter).length) filter.date = dateFilter;
  }
  if (options.q) filter.$text = { $search: options.q.trim() };

  const sortDirection = options.sort === "amount" ? "amount" : "date";
  const [docs, total] = await Promise.all([
    Transaction.find(filter)
      .select("merchant amount date pending category categorySource account")
      .sort({ [sortDirection]: -1, _id: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean() as unknown as Promise<LeanTransaction[]>,
    Transaction.countDocuments(filter),
  ]);
  return {
    items: await transactionDTOs(docs),
    page: pageInfo(options.page, options.limit, total),
  };
}

export async function getTransaction(
  userId: string,
  transactionId: string,
): Promise<TransactionDTO | null> {
  const objectId = oid(userId);
  const transactionObjectId = oid(transactionId);
  if (!objectId || !transactionObjectId) return null;
  const doc = (await Transaction.findOne({
    _id: transactionObjectId,
    user: objectId,
  })
    .select("merchant amount date pending category categorySource account")
    .lean()) as unknown as LeanTransaction | null;
  if (!doc) return null;
  const [dto] = await transactionDTOs([doc]);
  return dto ?? null;
}

export async function spentByCategory(
  userId: string,
  month: string,
): Promise<Map<string, number>> {
  const objectId = oid(userId);
  if (!objectId) return new Map();
  const { from, until } = monthBounds(month);
  const rows = await Transaction.aggregate<{ _id: string; spent: number }>([
    {
      $match: {
        user: objectId,
        date: { $gte: from, $lt: until },
        pending: false,
        amount: { $lt: 0 },
      },
    },
    { $group: { _id: "$category", spent: { $sum: "$amount" } } },
  ]);
  return new Map(rows.map((row) => [row._id, Math.abs(row.spent)]));
}

export async function listBudgets(
  userId: string,
  month: string,
): Promise<BudgetDTO[]> {
  const objectId = oid(userId);
  if (!objectId) return [];
  const [docs, spent] = await Promise.all([
    Budget.find({ user: objectId, month })
      .select("category month limitCents alertThreshold")
      .sort({ category: 1 })
      .limit(100)
      .lean() as unknown as Promise<LeanBudget[]>,
    spentByCategory(userId, month),
  ]);
  return docs.map((doc) => {
    const spentCents = spent.get(doc.category) ?? 0;
    const percent = doc.limitCents > 0 ? Math.round((spentCents / doc.limitCents) * 100) : 0;
    return {
      id: (doc as LeanBudget & { _id: Types.ObjectId })._id.toString(),
      category: doc.category,
      month: doc.month,
      limitCents: doc.limitCents,
      spentCents,
      remainingCents: doc.limitCents - spentCents,
      percent,
      status:
        spentCents > doc.limitCents
          ? "exceeded"
          : spentCents >= doc.limitCents * doc.alertThreshold
            ? "warning"
            : "ok",
      alertThreshold: doc.alertThreshold,
    };
  });
}

export async function listRules(userId: string): Promise<RuleDTO[]> {
  const objectId = oid(userId);
  if (!objectId) return [];
  const docs = (await CategoryRule.find({ user: objectId })
    .select("keyword category priority enabled")
    .sort({ priority: -1, keyword: 1 })
    .limit(100)
    .lean()) as unknown as LeanRule[];
  return docs.map((doc) => ({
    id: (doc as LeanRule & { _id: Types.ObjectId })._id.toString(),
    keyword: doc.keyword,
    category: doc.category,
    priority: doc.priority,
    enabled: doc.enabled,
  }));
}

export async function listRecurring(userId: string): Promise<RecurringDTO[]> {
  const objectId = oid(userId);
  if (!objectId) return [];
  const docs = (await Recurring.find({ user: objectId })
    .select("merchant category amountCents frequency dayOfMonth occurrences lastDate nextDate")
    .sort({ occurrences: -1, merchant: 1 })
    .limit(100)
    .lean()) as unknown as LeanRecurring[];
  return docs.map((doc) => ({
    id: (doc as LeanRecurring & { _id: Types.ObjectId })._id.toString(),
    merchant: doc.merchant,
    category: doc.category,
    amountCents: doc.amountCents,
    frequency: doc.frequency,
    dayOfMonth: doc.dayOfMonth,
    occurrences: doc.occurrences,
    lastDate: doc.lastDate.toISOString(),
    nextDate: doc.nextDate.toISOString(),
  }));
}

export async function getInsights(
  userId: string,
  month: string,
): Promise<InsightsDTO> {
  const objectId = oid(userId);
  const { from, until } = monthBounds(month);
  if (!objectId) {
    return {
      month,
      totals: {
        netWorthCents: 0,
        moneyInCents: 0,
        moneyOutCents: 0,
        postedCount: 0,
        pendingCount: 0,
      },
      byCategory: [],
      trend: [],
      topMerchants: [],
      recurring: [],
      budgetAlerts: 0,
      negativeBalanceCount: 0,
    };
  }

  const sixMonthsAgo = new Date(from);
  sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5);
  const ninetyDaysAgo = new Date(Date.now() - 90 * 86400000);

  const [accountRows, monthRows, categoryRows, trendRows, merchantRows, pendingCount, recurring, budgets] =
    await Promise.all([
      Account.aggregate<{ total: number; negative: number }>([
        { $match: { user: objectId, status: "active" } },
        {
          $group: {
            _id: null,
            total: { $sum: "$balance" },
            negative: { $sum: { $cond: [{ $lt: ["$balance", 0] }, 1, 0] } },
          },
        },
      ]),
      Transaction.aggregate<{ _id: string; inCents: number; outCents: number; count: number }>([
        {
          $match: {
            user: objectId,
            date: { $gte: from, $lt: until },
            pending: false,
          },
        },
        {
          $group: {
            _id: null,
            inCents: { $sum: { $cond: [{ $gt: ["$amount", 0] }, "$amount", 0] } },
            outCents: { $sum: { $cond: [{ $lt: ["$amount", 0] }, "$amount", 0] } },
            count: { $sum: 1 },
          },
        },
      ]),
      Transaction.aggregate<{ _id: string; total: number; count: number }>([
        {
          $match: {
            user: objectId,
            date: { $gte: from, $lt: until },
            pending: false,
            amount: { $lt: 0 },
          },
        },
        {
          $group: {
            _id: "$category",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: 1 } },
        { $limit: 12 },
      ]),
      Transaction.aggregate<{ _id: string; inCents: number; outCents: number }>([
        { $match: { user: objectId, date: { $gte: sixMonthsAgo, $lt: until }, pending: false } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$date" } },
            inCents: { $sum: { $cond: [{ $gt: ["$amount", 0] }, "$amount", 0] } },
            outCents: { $sum: { $cond: [{ $lt: ["$amount", 0] }, "$amount", 0] } },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Transaction.aggregate<{ _id: string; total: number; count: number }>([
        {
          $match: {
            user: objectId,
            date: { $gte: ninetyDaysAgo },
            pending: false,
            amount: { $lt: 0 },
          },
        },
        {
          $group: {
            _id: "$merchant",
            total: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: 1 } },
        { $limit: 8 },
      ]),
      Transaction.countDocuments({ user: objectId, pending: true }),
      listRecurring(userId),
      listBudgets(userId, month),
    ]);

  const accountSummary = accountRows[0];
  const monthSummary = monthRows[0];
  const budgetAlerts = budgets.filter((budget) => budget.status === "exceeded").length;

  return {
    month,
    totals: {
      netWorthCents: accountSummary?.total ?? 0,
      moneyInCents: monthSummary?.inCents ?? 0,
      moneyOutCents: Math.abs(monthSummary?.outCents ?? 0),
      postedCount: monthSummary?.count ?? 0,
      pendingCount,
    },
    byCategory: categoryRows.map((row) => ({
      category: row._id,
      totalCents: Math.abs(row.total),
      count: row.count,
    })),
    trend: trendRows.map((row) => ({
      month: row._id,
      inCents: row.inCents,
      outCents: Math.abs(row.outCents),
    })),
    topMerchants: merchantRows.map((row) => ({
      merchant: row._id,
      totalCents: Math.abs(row.total),
      count: row.count,
    })),
    recurring,
    budgetAlerts,
    negativeBalanceCount: accountSummary?.negative ?? 0,
  };
}
