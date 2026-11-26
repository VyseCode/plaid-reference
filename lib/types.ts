export type InstitutionDTO = {
  slug: string;
  name: string;
  type: string;
  country: string;
  initials: string;
  primaryColor: string;
  capabilities: string[];
};

export type LinkDTO = {
  id: string;
  institutionSlug: string;
  institutionName: string;
  status: "active" | "needs_reconnect" | "unlinked";
  linkedAt: string;
  lastSyncedAt: string | null;
  syncCount: number;
  accountCount: number;
};

export type AccountDTO = {
  id: string;
  name: string;
  type: string;
  mask: string;
  balance: number;
  availableBalance: number;
  currency: string;
  status: "active" | "unlinked";
  institutionName: string;
  institutionSlug: string;
  institutionColor: string;
  initials: string;
  lastSyncedAt: string | null;
};

export type TransactionDTO = {
  id: string;
  merchant: string;
  amount: number;
  date: string;
  pending: boolean;
  category: string;
  categorySource: "rule" | "user";
  accountId: string;
  accountName: string;
  accountMask: string;
  institutionName: string;
};

export type BudgetDTO = {
  id: string;
  category: string;
  month: string;
  limitCents: number;
  spentCents: number;
  remainingCents: number;
  percent: number;
  status: "ok" | "warning" | "exceeded";
  alertThreshold: number;
};

export type RuleDTO = {
  id: string;
  keyword: string;
  category: string;
  priority: number;
  enabled: boolean;
};

export type RecurringDTO = {
  id: string;
  merchant: string;
  category: string;
  amountCents: number;
  frequency: string;
  dayOfMonth: number;
  occurrences: number;
  lastDate: string;
  nextDate: string;
};

export type PageInfo = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
};

export type Paginated<T> = {
  items: T[];
  page: PageInfo;
};

export type InsightsDTO = {
  month: string;
  totals: {
    netWorthCents: number;
    moneyInCents: number;
    moneyOutCents: number;
    postedCount: number;
    pendingCount: number;
  };
  byCategory: Array<{ category: string; totalCents: number; count: number }>;
  trend: Array<{ month: string; inCents: number; outCents: number }>;
  topMerchants: Array<{ merchant: string; totalCents: number; count: number }>;
  recurring: RecurringDTO[];
  budgetAlerts: number;
  negativeBalanceCount: number;
};
