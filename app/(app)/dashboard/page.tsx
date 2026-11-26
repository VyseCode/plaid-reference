import Link from "next/link";
import { getSession } from "@/lib/auth";
import {
  getInsights,
  listAccounts,
  listBudgets,
  listInstitutions,
  listLinks,
  listTransactions,
} from "@/lib/queries";
import { formatMoney, monthKey } from "@/lib/finance";
import { CATEGORIES } from "@/data/generator.mjs";
import { DonutChart, TrendChart } from "@/components/Charts";
import { LinkActions } from "@/components/LinkActions";
import { LinkDialog } from "@/components/LinkDialog";
import { AlertIcon, ArrowDownIcon, ArrowUpIcon } from "@/components/Icons";
import { EmptyState, MonthNav, PageHeader, ProgressBar, StatCard } from "@/components/ui";

export default async function DashboardPage(props: PageProps<"/dashboard">) {
  const searchParams = await props.searchParams;
  const month =
    typeof searchParams.month === "string" && /^\d{4}-\d{2}$/.test(searchParams.month)
      ? searchParams.month
      : monthKey(new Date());
  const session = await getSession();
  const userId = session?.userId ?? "";

  const [insights, accounts, links, recent, budgets, institutions] = await Promise.all([
    getInsights(userId, month),
    listAccounts(userId, { page: 1, limit: 100 }),
    listLinks(userId),
    listTransactions(userId, { page: 1, limit: 6 }),
    listBudgets(userId, month),
    listInstitutions({ page: 1, limit: 24 }),
  ]);

  const stale = links.filter((link) => link.status === "needs_reconnect");
  const alerts = insights.budgetAlerts + insights.negativeBalanceCount + stale.length;

  return (
    <>
      <PageHeader
        eyebrow="Your financial picture"
        title="Overview"
        description="A consolidated view of linked accounts, this month's spending and anything that needs attention."
        actions={<MonthNav month={month} />}
      />

      {alerts > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-[#ecd9bd] bg-[#fdf7ec] px-4 py-3 text-sm">
          <span className="flex items-center gap-2 font-semibold text-[#8a6119]">
            <AlertIcon className="h-4 w-4" />
            {alerts} item{alerts === 1 ? "" : "s"} need attention
          </span>
          <span className="muted">
            {insights.budgetAlerts > 0 && `${insights.budgetAlerts} budget over limit · `}
            {insights.negativeBalanceCount > 0 && `${insights.negativeBalanceCount} negative balance · `}
            {stale.length > 0 && `${stale.length} connection needs reconnect`}
          </span>
          <Link href="/budgets" className="ml-auto font-semibold text-[#0b6b5b] hover:underline">
            Review budgets →
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Net worth"
          value={formatMoney(insights.totals.netWorthCents)}
          hint={`${accounts.items.filter((item) => item.status === "active").length} active accounts`}
          tone={insights.totals.netWorthCents < 0 ? "negative" : "default"}
        />
        <StatCard
          label="Money in"
          value={formatMoney(insights.totals.moneyInCents)}
          hint={`${month} · posted only`}
          tone="positive"
        />
        <StatCard
          label="Money out"
          value={formatMoney(insights.totals.moneyOutCents)}
          hint={`${insights.totals.postedCount} posted transactions`}
        />
        <StatCard
          label="Budget alerts"
          value={String(insights.budgetAlerts)}
          hint={`${budgets.length} budgets this month`}
          tone={insights.budgetAlerts > 0 ? "negative" : "default"}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Where it went</h2>
            <Link href="/insights" className="text-xs font-semibold text-[#0b6b5b] hover:underline">
              Full insights →
            </Link>
          </div>
          <DonutChart data={insights.byCategory} />
        </section>
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Six-month trend</h2>
          <TrendChart data={insights.trend} />
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#dce3dc] px-5 py-4">
            <h2 className="font-semibold">Recent activity</h2>
            <Link href="/transactions" className="text-xs font-semibold text-[#0b6b5b] hover:underline">
              All transactions →
            </Link>
          </div>
          {recent.items.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No transactions yet"
                text="Link an institution and sync to bring in your first transactions."
              />
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Merchant</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {recent.items.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>
                      <p className="font-medium">{transaction.merchant}</p>
                      <p className="muted text-xs">{transaction.accountName} ·· {transaction.accountMask}</p>
                    </td>
                    <td><span className="pill bg-[#f3f6f2]">{transaction.category}</span></td>
                    <td className="num muted text-xs">{transaction.date.slice(0, 10)}</td>
                    <td className={`num text-right font-semibold ${transaction.amount > 0 ? "text-[#0b6b5b]" : ""}`}>
                      {transaction.amount > 0 ? "+" : ""}{formatMoney(transaction.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Budget pulse</h2>
            <Link href="/budgets" className="text-xs font-semibold text-[#0b6b5b] hover:underline">Manage</Link>
          </div>
          <div className="space-y-4">
            {budgets.slice(0, 5).map((budget) => (
              <div key={budget.id}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium">{budget.category}</span>
                  <span className="num muted">{budget.percent}%</span>
                </div>
                <ProgressBar percent={budget.percent} tone={budget.status} />
              </div>
            ))}
            {budgets.length === 0 && (
              <p className="muted text-sm">No budgets for {month} yet.</p>
            )}
          </div>
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Accounts</h2>
            <Link href="/accounts" className="text-xs font-semibold text-[#0b6b5b] hover:underline">All accounts →</Link>
          </div>
          <ul className="space-y-3">
            {accounts.items.slice(0, 5).map((account) => (
              <li key={account.id} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold text-white"
                    style={{ background: account.institutionColor }}
                  >
                    {account.initials}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{account.name}</p>
                    <p className="muted text-xs">{account.institutionName} ·· {account.mask}</p>
                  </div>
                </div>
                <span className={`num text-sm font-semibold ${account.balance < 0 ? "text-[#c75b32]" : ""}`}>
                  {formatMoney(account.balance)}
                </span>
              </li>
            ))}
            {accounts.items.length === 0 && <li className="muted text-sm">No linked accounts yet.</li>}
          </ul>
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Connections</h2>
            <LinkDialog institutions={institutions.items} compact />
          </div>
          <ul className="space-y-3">
            {links.map((link) => (
              <li key={link.id} className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{link.institutionName}</p>
                  <p className="muted text-xs">
                    {link.accountCount} accounts · {link.syncCount} syncs · {link.status.replace("_", " ")}
                  </p>
                </div>
                <LinkActions link={link} institutions={institutions.items} />
              </li>
            ))}
            {links.length === 0 && <li className="muted text-sm">No institutions linked yet.</li>}
          </ul>
        </section>
      </div>

      <div className="muted mt-6 flex flex-wrap items-center gap-4 text-xs">
        <span className="flex items-center gap-1.5"><ArrowUpIcon className="h-3.5 w-3.5 text-[#0b6b5b]" /> Income categories: {CATEGORIES.includes("Income") ? "included" : "excluded"}</span>
        <span className="flex items-center gap-1.5"><ArrowDownIcon className="h-3.5 w-3.5 text-[#c2703a]" /> Pending transactions excluded from budgets and insights.</span>
      </div>
    </>
  );
}
