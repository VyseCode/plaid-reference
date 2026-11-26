import { categorize } from "@/data/generator.mjs";

export type RuleLike = {
  keyword: string;
  category: string;
  priority: number;
  enabled?: boolean;
};

export function categoryForMerchant(merchant: string, rules: RuleLike[]): string {
  return categorize(
    merchant,
    rules.filter((rule) => rule.enabled !== false),
  );
}

export function monthKey(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthBounds(month: string): { from: Date; until: Date } {
  const [year, number] = month.split("-").map(Number);
  return {
    from: new Date(Date.UTC(year, number - 1, 1)),
    until: new Date(Date.UTC(year, number, 1)),
  };
}

export function formatMoney(cents: number, currency = "USD"): string {
  const sign = cents < 0 ? "-" : "";
  const absolute = Math.abs(cents);
  const dollars = Math.floor(absolute / 100);
  const pennies = absolute % 100;
  return `${sign}$${dollars.toLocaleString("en-US")}.${String(pennies).padStart(2, "0")} ${currency}`;
}

export function compactMoney(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const absolute = Math.abs(cents) / 100;
  if (absolute >= 1000000) return `${sign}$${(absolute / 1000000).toFixed(1)}M`;
  if (absolute >= 10000) return `${sign}$${(absolute / 1000).toFixed(1)}k`;
  return `${sign}$${absolute.toFixed(0)}`;
}

export type RecurringRow = {
  merchant: string;
  amount: number;
  date: Date;
  category: string;
  account: string;
};

export type RecurringCandidate = {
  merchant: string;
  category: string;
  amountCents: number;
  account: string;
  frequency: "monthly" | "weekly" | "yearly";
  dayOfMonth: number;
  occurrences: number;
  firstDate: Date;
  lastDate: Date;
  nextDate: Date;
};

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[middle - 1] + sorted[middle]) / 2)
    : sorted[middle];
}

export function detectRecurring(rows: RecurringRow[]): RecurringCandidate[] {
  const groups = new Map<string, RecurringRow[]>();
  for (const row of rows) {
    if (row.amount >= 0 || row.category === "Income") continue;
    const key = row.merchant.trim().toLowerCase();
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }

  const candidates: RecurringCandidate[] = [];
  for (const [, group] of groups) {
    if (group.length < 3) continue;
    group.sort((a, b) => a.date.getTime() - b.date.getTime());

    const byMonth = new Map<string, RecurringRow[]>();
    for (const row of group) {
      const key = monthKey(row.date);
      const bucket = byMonth.get(key) ?? [];
      bucket.push(row);
      byMonth.set(key, bucket);
    }
    const months = [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b));
    if (months.length < 3) continue;

    const days = months.map(([, bucket]) => bucket[0].date.getUTCDate());
    const amounts = months.map(([, bucket]) => Math.abs(bucket[0].amount));
    const middleDay = median(days);
    const middleAmount = median(amounts);
    const dayOk = days.filter((day) => Math.abs(day - middleDay) <= 3).length;
    const amountOk = amounts.filter(
      (amount) => Math.abs(amount - middleAmount) <= middleAmount * 0.2,
    ).length;
    if (dayOk < 3 || amountOk < 3) continue;

    const lastDate = group[group.length - 1].date;
    const nextDate = new Date(
      Date.UTC(lastDate.getUTCFullYear(), lastDate.getUTCMonth() + 1, Math.min(middleDay, 28)),
    );

    candidates.push({
      merchant: group[0].merchant,
      category: group[0].category,
      amountCents: -middleAmount,
      account: group[0].account,
      frequency: "monthly",
      dayOfMonth: middleDay,
      occurrences: months.length,
      firstDate: group[0].date,
      lastDate,
      nextDate,
    });
  }

  return candidates.sort((a, b) => b.occurrences - a.occurrences).slice(0, 25);
}
