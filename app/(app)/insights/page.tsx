import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getInsights } from "@/lib/queries";
import { CATEGORY_COLORS } from "@/data/generator.mjs";
import { formatMoney, monthKey } from "@/lib/finance";
import { DonutChart, MerchantBars, TrendChart } from "@/components/Charts";
import { AlertIcon } from "@/components/Icons";
import { EmptyState, MonthNav, PageHeader, StatCard } from "@/components/ui";

export default async function InsightsPage(props: PageProps<"/insights">) {
  const searchParams = await props.searchParams;
  const month =
    typeof searchParams.month === "string" && /^\d{4}-\d{2}$/.test(searchParams.month)
      ? searchParams.month
      : monthKey(new Date());
  const session = await getSession();
  const insights = await getInsights(session?.userId ?? "", month);

  return (
    <>
      <PageHeader
        eyebrow="Spending signals"
        title="Insights"
        description="Category mix, six-month movement, top merchants and recurring charges — derived from your own transaction history."
        actions={<MonthNav month={month} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Posted transactions" value={String(insights.totals.postedCount)} hint={month} />
        <StatCard label="Pending" value={String(insights.totals.pendingCount)} hint="excluded from totals" />
        <StatCard label="Recurring detected" value={String(insights.recurring.length)} hint="monthly patterns" />
        <StatCard
          label="Negative balances"
          value={String(insights.negativeBalanceCount)}
          hint="credit or overdrawn"
          tone={insights.negativeBalanceCount > 0 ? "negative" : "default"}
        />
      </div>

      {insights.budgetAlerts > 0 && (
        <div className="mt-5 flex gap-3 rounded-xl border border-[#ecd9bd] bg-[#fdf7ec] px-4 py-3 text-sm">
          <AlertIcon className="h-5 w-5 shrink-0 text-[#a8791c]" />
          <p>
            {insights.budgetAlerts} budget{insights.budgetAlerts === 1 ? " is" : "s are"} over limit.{" "}
            <Link href="/budgets" className="font-semibold text-[#8a6119] hover:underline">Review budgets →</Link>
          </p>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-5 font-semibold">Spending mix</h2>
          <DonutChart data={insights.byCategory} />
        </section>
        <section className="card p-5">
          <h2 className="mb-5 font-semibold">Income vs spending</h2>
          <TrendChart data={insights.trend} />
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Top merchants · last 90 days</h2>
          <MerchantBars data={insights.topMerchants} />
        </section>
        <section className="card p-5">
          <h2 className="mb-1 font-semibold">Recurring charges</h2>
          <p className="muted mb-4 text-xs">
            Detected from at least three monthly occurrences with a stable day and amount.
          </p>
          {insights.recurring.length === 0 ? (
            <EmptyState title="No recurring charges yet" text="Sync a few months of activity to surface subscriptions and bills." />
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Merchant</th>
                    <th>Category</th>
                    <th className="text-right">Typical</th>
                    <th className="text-right">Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {insights.recurring.slice(0, 12).map((item) => (
                    <tr key={item.id}>
                      <td>
                        <p className="font-medium">{item.merchant}</p>
                        <p className="muted text-xs num">next ~{item.nextDate.slice(0, 10)}</p>
                      </td>
                      <td>
                        <span
                          className="pill"
                          style={{
                            color: CATEGORY_COLORS[item.category] ?? "#62706a",
                            borderColor: "#dce3dc",
                          }}
                        >
                          {item.category}
                        </span>
                      </td>
                      <td className="num text-right font-semibold">{formatMoney(item.amountCents)}</td>
                      <td className="num text-right muted">{item.occurrences}×</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
