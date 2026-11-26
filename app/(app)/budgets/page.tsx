import { getSession } from "@/lib/auth";
import { listBudgets } from "@/lib/queries";
import { CATEGORIES } from "@/data/generator.mjs";
import { formatMoney, monthKey } from "@/lib/finance";
import { BudgetManager } from "@/components/BudgetManager";
import { AlertIcon } from "@/components/Icons";
import { EmptyState, MonthNav, PageHeader, ProgressBar } from "@/components/ui";

export default async function BudgetsPage(props: PageProps<"/budgets">) {
  const searchParams = await props.searchParams;
  const month =
    typeof searchParams.month === "string" && /^\d{4}-\d{2}$/.test(searchParams.month)
      ? searchParams.month
      : monthKey(new Date());
  const session = await getSession();
  const budgets = await listBudgets(session?.userId ?? "", month);
  const exceeded = budgets.filter((budget) => budget.status === "exceeded");
  const totalLimit = budgets.reduce((sum, budget) => sum + budget.limitCents, 0);
  const totalSpent = budgets.reduce((sum, budget) => sum + budget.spentCents, 0);

  return (
    <>
      <PageHeader
        eyebrow="Spending plan"
        title="Budgets"
        description="Monthly category limits measured against posted spending. Pending transactions never count toward a budget."
        actions={<MonthNav month={month} />}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wider">Planned</p>
          <p className="num mt-2 text-xl font-semibold">{formatMoney(totalLimit)}</p>
        </div>
        <div className="card p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wider">Posted spend</p>
          <p className="num mt-2 text-xl font-semibold">{formatMoney(totalSpent)}</p>
        </div>
        <div className="card p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wider">Status</p>
          <p className={`mt-2 text-xl font-semibold ${exceeded.length ? "text-[#c75b32]" : "text-[#0b6b5b]"}`}>
            {exceeded.length ? `${exceeded.length} over limit` : "All on track"}
          </p>
        </div>
      </div>

      {exceeded.length > 0 && (
        <div className="mt-5 flex gap-3 rounded-xl border border-[#ecd9bd] bg-[#fdf7ec] px-4 py-3 text-sm">
          <AlertIcon className="h-5 w-5 shrink-0 text-[#a8791c]" />
          <p>
            <strong>{exceeded.map((item) => item.category).join(", ")}</strong> exceeded its limit this month.
            Adjust a limit below or recategorize the transactions that belong elsewhere.
          </p>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
        <section>
          <h2 className="mb-3 font-semibold">Progress for {month}</h2>
          {budgets.length === 0 ? (
            <EmptyState title="No budgets yet" text="Add your first monthly category limit using the form." />
          ) : (
            <div className="space-y-3">
              {budgets.map((budget) => (
                <div key={budget.id} className="card p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{budget.category}</span>
                    <span className="num text-sm">
                      {formatMoney(budget.spentCents)} <span className="muted">/ {formatMoney(budget.limitCents)}</span>
                    </span>
                  </div>
                  <ProgressBar percent={budget.percent} tone={budget.status} />
                  <p className="muted mt-2 text-xs">
                    {budget.status === "exceeded"
                      ? `${formatMoney(Math.abs(budget.remainingCents))} over limit`
                      : `${formatMoney(budget.remainingCents)} remaining`}
                    {" · "}alerts at {Math.round(budget.alertThreshold * 100)}%
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 font-semibold">Manage budgets</h2>
          <BudgetManager categories={CATEGORIES} month={month} budgets={budgets} />
          <p className="muted mt-4 text-xs">
            Budget categories apply across every linked account. Unlinking an account keeps historical
            spending and its budgets intact.
          </p>
        </section>
      </div>
    </>
  );
}
