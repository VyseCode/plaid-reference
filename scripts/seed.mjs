import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import {
  DEFAULT_RULES,
  INSTITUTIONS,
  generateAccounts,
  generateTransactions,
} from "../data/generator.mjs";

const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/plaid_ref";

const userSchema = new mongoose.Schema(
  { name: String, email: { type: String, unique: true, lowercase: true }, password: String },
  { timestamps: true },
);

const institutionSchema = new mongoose.Schema(
  {
    slug: { type: String, unique: true },
    name: String,
    type: String,
    country: String,
    initials: String,
    primaryColor: String,
    capabilities: [String],
  },
  { timestamps: true },
);
institutionSchema.index({ type: 1, name: 1 });

const linkSchema = new mongoose.Schema(
  {
    user: mongoose.Schema.Types.ObjectId,
    institutionSlug: String,
    institutionName: String,
    accessToken: String,
    status: String,
    linkedAt: Date,
    lastSyncedAt: Date,
    syncCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);
linkSchema.index({ user: 1, institutionSlug: 1 }, { unique: true });
linkSchema.index({ user: 1, status: 1, updatedAt: -1 });

const accountSchema = new mongoose.Schema(
  {
    user: mongoose.Schema.Types.ObjectId,
    link: mongoose.Schema.Types.ObjectId,
    externalId: String,
    institutionSlug: String,
    institutionName: String,
    name: String,
    type: String,
    mask: String,
    balance: Number,
    availableBalance: Number,
    currency: String,
    status: String,
    lastSyncedAt: Date,
  },
  { timestamps: true },
);
accountSchema.index({ user: 1, externalId: 1 }, { unique: true });
accountSchema.index({ user: 1, type: 1, status: 1 });
accountSchema.index({ user: 1, createdAt: -1 });

const transactionSchema = new mongoose.Schema(
  {
    user: mongoose.Schema.Types.ObjectId,
    account: mongoose.Schema.Types.ObjectId,
    link: mongoose.Schema.Types.ObjectId,
    providerTxnId: String,
    merchant: String,
    amount: Number,
    date: Date,
    pending: Boolean,
    category: String,
    categorySource: String,
    recategorizedAt: Date,
    currency: String,
  },
  { timestamps: true },
);
transactionSchema.index({ user: 1, providerTxnId: 1 }, { unique: true });
transactionSchema.index({ account: 1, providerTxnId: 1 }, { unique: true });
transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, category: 1, date: -1 });
transactionSchema.index({ user: 1, account: 1, date: -1 });
transactionSchema.index({ user: 1, pending: 1, date: -1 });
transactionSchema.index({ merchant: "text" });

const ruleSchema = new mongoose.Schema(
  { user: mongoose.Schema.Types.ObjectId, keyword: String, category: String, priority: Number, enabled: Boolean },
  { timestamps: true },
);
ruleSchema.index({ user: 1, keyword: 1 }, { unique: true });

const budgetSchema = new mongoose.Schema(
  {
    user: mongoose.Schema.Types.ObjectId,
    category: String,
    month: String,
    limitCents: Number,
    alertThreshold: Number,
  },
  { timestamps: true },
);
budgetSchema.index({ user: 1, category: 1, month: 1 }, { unique: true });

const recurringSchema = new mongoose.Schema(
  {
    user: mongoose.Schema.Types.ObjectId,
    account: mongoose.Schema.Types.ObjectId,
    merchant: String,
    category: String,
    amountCents: Number,
    frequency: String,
    dayOfMonth: Number,
    occurrences: Number,
    firstDate: Date,
    lastDate: Date,
    nextDate: Date,
  },
  { timestamps: true },
);
recurringSchema.index({ user: 1, merchant: 1, frequency: 1 }, { unique: true });

const User = mongoose.model("User", userSchema);
const Institution = mongoose.model("Institution", institutionSchema);
const Link = mongoose.model("Link", linkSchema);
const Account = mongoose.model("Account", accountSchema);
const Transaction = mongoose.model("Transaction", transactionSchema);
const CategoryRule = mongoose.model("CategoryRule", ruleSchema);
const Budget = mongoose.model("Budget", budgetSchema);
const Recurring = mongoose.model("Recurring", recurringSchema);

const DEMOS = [
  {
    email: "alex@example.com",
    name: "Alex Morgan",
    links: ["northstar-bank", "summit-savings", "bluepeak-card", "frontier-brokerage", "marlow-bank"],
    needsReconnect: "bluepeak-card",
    unlinked: "marlow-bank",
    budgets: { Groceries: 62000, Dining: 14000, Transport: 26000, Shopping: 48000, Utilities: 24000, Entertainment: 12000 },
  },
  {
    email: "priya@example.com",
    name: "Priya Sharma",
    links: ["cedar-credit-union", "harbor-financial", "atlas-card"],
    needsReconnect: "atlas-card",
    budgets: { Groceries: 52000, Dining: 28000, Transport: 18000, Shopping: 42000, Utilities: 20000, Entertainment: 15000 },
  },
  {
    email: "marcus@example.com",
    name: "Marcus Lee",
    links: ["meridian-bank", "oakline-bank", "ridgeline-card"],
    budgets: { Groceries: 48000, Dining: 24000, Transport: 30000, Shopping: 32000, Utilities: 22000, Entertainment: 14000 },
  },
  {
    email: "sofia@example.com",
    name: "Sofia Rodriguez",
    links: ["verdant-bank", "lakeshore-credit", "hollow-brokerage"],
    budgets: { Groceries: 58000, Dining: 26000, Transport: 22000, Shopping: 38000, Utilities: 21000, Entertainment: 13000 },
  },
];

function monthKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function tokenFor(userId, slug) {
  let hash = 2166136261;
  const input = `${userId}:${slug}`;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `local.${(hash >>> 0).toString(36)}`;
}

function categorize(merchant, rules) {
  const haystack = merchant.toLowerCase();
  let best = "Uncategorized";
  let priority = -1;
  for (const rule of rules) {
    if (haystack.includes(rule.keyword) && rule.priority > priority) {
      best = rule.category;
      priority = rule.priority;
    }
  }
  return best;
}

function detectRecurring(rows) {
  const groups = new Map();
  for (const row of rows.filter((item) => item.amount < 0 && item.category !== "Income")) {
    const key = row.merchant.toLowerCase();
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const result = [];
  for (const group of groups.values()) {
    if (group.length < 3) continue;
    group.sort((a, b) => a.date - b.date);
    const byMonth = new Map();
    for (const row of group) {
      const key = monthKey(row.date);
      byMonth.set(key, [...(byMonth.get(key) ?? []), row]);
    }
    const months = [...byMonth.values()];
    if (months.length < 3) continue;
    const days = months.map((bucket) => bucket[0].date.getUTCDate());
    const amounts = months.map((bucket) => Math.abs(bucket[0].amount));
    const sortedDays = [...days].sort((a, b) => a - b);
    const medianDay = sortedDays[Math.floor(sortedDays.length / 2)];
    const sortedAmounts = [...amounts].sort((a, b) => a - b);
    const medianAmount = sortedAmounts[Math.floor(sortedAmounts.length / 2)];
    if (days.filter((day) => Math.abs(day - medianDay) <= 3).length < 3) continue;
    if (amounts.filter((amount) => Math.abs(amount - medianAmount) <= medianAmount * 0.2).length < 3) continue;
    const last = group[group.length - 1].date;
    result.push({
      merchant: group[0].merchant,
      category: group[0].category,
      amountCents: -medianAmount,
      account: group[0].account,
      frequency: "monthly",
      dayOfMonth: medianDay,
      occurrences: months.length,
      firstDate: group[0].date,
      lastDate: last,
      nextDate: new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1, Math.min(medianDay, 28))),
    });
  }
  return result.sort((a, b) => b.occurrences - a.occurrences).slice(0, 25);
}

async function main() {
  await mongoose.connect(URI);
  await Promise.all([
    User.createIndexes(),
    Institution.createIndexes(),
    Link.createIndexes(),
    Account.createIndexes(),
    Transaction.createIndexes(),
    CategoryRule.createIndexes(),
    Budget.createIndexes(),
    Recurring.createIndexes(),
  ]);

  await Promise.all([
    Transaction.deleteMany({}),
    Recurring.deleteMany({}),
    Budget.deleteMany({}),
    CategoryRule.deleteMany({}),
    Account.deleteMany({}),
    Link.deleteMany({}),
    Institution.deleteMany({}),
    User.deleteMany({}),
  ]);

  const password = await bcrypt.hash("password123", 12);
  const users = await User.create(
    DEMOS.map((demo, index) => ({
      _id: new mongoose.Types.ObjectId(`65f00000000000000000000${index + 1}`),
      name: demo.name,
      email: demo.email,
      password,
    })),
  );
  await Institution.create(INSTITUTIONS);

  const now = new Date();
  now.setUTCHours(12, 0, 0, 0);
  const since = new Date(now.getTime() - 180 * 86400000);
  let transactionCount = 0;
  let recurringCount = 0;

  for (let index = 0; index < DEMOS.length; index += 1) {
    const demo = DEMOS[index];
    const user = users[index];
    const rules = DEFAULT_RULES.map((rule) => ({ ...rule }));
    await CategoryRule.create(
      rules.map((rule) => ({ user: user._id, ...rule, enabled: true })),
    );

    const month = monthKey(now);
    await Budget.create(
      Object.entries(demo.budgets).map(([category, limitCents]) => ({
        user: user._id,
        category,
        month,
        limitCents,
        alertThreshold: 0.8,
      })),
    );

    for (const slug of demo.links) {
      const institution = INSTITUTIONS.find((item) => item.slug === slug);
      const status = slug === demo.unlinked
        ? "unlinked"
        : slug === demo.needsReconnect
          ? "needs_reconnect"
          : "active";
      const link = await Link.create({
        user: user._id,
        institutionSlug: slug,
        institutionName: institution.name,
        accessToken: tokenFor(user._id.toString(), slug),
        status,
        linkedAt: new Date(now.getTime() - (20 + index * 4) * 86400000),
        lastSyncedAt: status === "needs_reconnect"
          ? new Date(now.getTime() - 61 * 86400000)
          : new Date(now.getTime() - 2 * 86400000),
        syncCount: status === "active" ? 4 : 1,
      });

      const adapterAccounts = generateAccounts(user._id.toString(), slug);
      if (slug === "northstar-bank") adapterAccounts[0].balance = -8520;

      const accounts = await Account.create(
        adapterAccounts.map((account) => ({
          user: user._id,
          link: link._id,
          externalId: account.externalId,
          institutionSlug: slug,
          institutionName: institution.name,
          name: account.name,
          type: account.type,
          mask: account.mask,
          balance: account.balance,
          availableBalance: account.availableBalance,
          currency: account.currency,
          status: status === "unlinked" ? "unlinked" : "active",
          lastSyncedAt: link.lastSyncedAt,
        })),
      );

      if (status === "unlinked") continue;

      const operations = [];
      const recurringRows = [];
      for (let accountIndex = 0; accountIndex < accounts.length; accountIndex += 1) {
        const account = accounts[accountIndex];
        const rows = generateTransactions(
          user._id.toString(),
          slug,
          adapterAccounts[accountIndex],
          since,
          now,
        );
        for (const row of rows) {
          const category = categorize(row.merchant, rules);
          operations.push({
            updateOne: {
              filter: { user: user._id, providerTxnId: row.providerTxnId },
              update: {
                $setOnInsert: {
                  user: user._id,
                  account: account._id,
                  link: link._id,
                  providerTxnId: row.providerTxnId,
                  merchant: row.merchant,
                  amount: row.amount,
                  date: new Date(row.date),
                  pending: row.pending,
                  category,
                  categorySource: "rule",
                  currency: row.currency,
                },
              },
              upsert: true,
            },
          });
          recurringRows.push({
            merchant: row.merchant,
            amount: row.amount,
            date: new Date(row.date),
            category,
            account: account._id,
          });
        }
      }
      if (operations.length) {
        await Transaction.bulkWrite(operations, { ordered: false });
        transactionCount += operations.length;
      }
      const detected = detectRecurring(recurringRows);
      for (const candidate of detected) {
        await Recurring.updateOne(
          { user: user._id, merchant: candidate.merchant, frequency: candidate.frequency },
          { $setOnInsert: { user: user._id, ...candidate } },
          { upsert: true },
        );
      }
      recurringCount += detected.length;
    }
  }

  const counts = {
    users: await User.countDocuments(),
    institutions: await Institution.countDocuments(),
    links: await Link.countDocuments(),
    accounts: await Account.countDocuments(),
    transactions: await Transaction.countDocuments(),
    rules: await CategoryRule.countDocuments(),
    budgets: await Budget.countDocuments(),
    recurring: await Recurring.countDocuments(),
  };
  console.log("Seeded plaid_ref:", JSON.stringify(counts));
  console.log(
    `Generated ${transactionCount} transaction attempts and ${recurringCount} recurring detections.`,
  );
  console.log("Demo login: alex@example.com / password123 (all demo accounts use password123)");
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
