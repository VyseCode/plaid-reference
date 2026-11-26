import Link from "next/link";
import { getSession } from "@/lib/auth";
import { listAccounts, listTransactions } from "@/lib/queries";
import { formatMoney } from "@/lib/finance";
import { CATEGORIES } from "@/data/generator.mjs";
import { CategoryPicker } from "@/components/CategoryPicker";
import { EmptyState, PageHeader, Pagination } from "@/components/ui";

export default async function TransactionsPage(props: PageProps<"/transactions">) {
  const searchParams = await props.searchParams;
  const page = Number(searchParams.page ?? 1) || 1;
  const limit = Math.min(Math.max(Number(searchParams.limit ?? 20) || 20, 1), 100);
  const value = (key: string) =>
    typeof searchParams[key] === "string" ? String(searchParams[key]) : "";
  const q = value("q");
  const category = value("category");
  const status = value("status");
  const accountId = value("accountId");
  const from = value("from");
  const to = value("to");
  const sort = value("sort") || "date";
  const session = await getSession();
  const userId = session?.userId ?? "";

  const [result, accounts] = await Promise.all([
    listTransactions(userId, { q, category, status, accountId, from, to, sort, page, limit }),
    listAccounts(userId, { page: 1, limit: 100 }),
  ]);

  const baseParams: Record<string, string> = {};
  for (const [key, val] of Object.entries({ q, category, status, accountId, from, to, sort })) {
    if (val) baseParams[key] = val;
  }
  if (limit !== 20) baseParams.limit = String(limit);

  const net = result.items.reduce((sum, item) => sum + item.amount, 0);

  return (
    <>
      <PageHeader
        eyebrow="Activity ledger"
        title="Transactions"
        description="Search merchant names, filter by state or category, and correct a category — optionally across that merchant's full history."
      />

      <form method="get" className="card mb-5 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[12rem] flex-1">
          <label htmlFor="txn-q" className="label">Search merchant</label>
          <input id="txn-q" name="q" className="input" defaultValue={q} placeholder="Netflix" />
        </div>
        <div className="w-40">
          <label htmlFor="txn-category" className="label">Category</label>
          <select id="txn-category" name="category" className="input" defaultValue={category}>
            <option value="">All categories</option>
            {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <div className="w-36">
          <label htmlFor="txn-status" className="label">Status</label>
          <select id="txn-status" name="status" className="input" defaultValue={status}>
            <option value="">All</option>
            <option value="posted">Posted</option>
            <option value="pending">Pending</option>
          </select>
        </div>
        <div className="w-44">
          <label htmlFor="txn-account" className="label">Account</label>
          <select id="txn-account" name="accountId" className="input" defaultValue={accountId}>
            <option value="">All accounts</option>
            {accounts.items.map((account) => (
              <option key={account.id} value={account.id}>{account.name} ·· {account.mask}</option>
            ))}
          </select>
        </div>
        <div className="w-32">
          <label htmlFor="txn-from" className="label">From</label>
          <input id="txn-from" name="from" type="date" className="input" defaultValue={from} />
        </div>
        <div className="w-32">
          <label htmlFor="txn-to" className="label">To</label>
          <input id="txn-to" name="to" type="date" className="input" defaultValue={to} />
        </div>
        <div className="w-28">
          <label htmlFor="txn-sort" className="label">Sort</label>
          <select id="txn-sort" name="sort" className="input" defaultValue={sort}>
            <option value="date">Newest</option>
            <option value="amount">Amount</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary">Apply</button>
        {(q || category || status || accountId || from || to) && (
          <Link href="/transactions" className="btn btn-ghost">Clear</Link>
        )}
      </form>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="muted text-sm">
          {result.page.total} matching transactions · page {result.page.page} of {result.page.totalPages}
        </p>
        <p className="text-sm">
          <span className="muted">Net on this page: </span>
          <span className={`num font-semibold ${net < 0 ? "text-[#c75b32]" : "text-[#0b6b5b]"}`}>
            {formatMoney(net)}
          </span>
        </p>
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          text="No transactions match these filters. Sync a linked institution or widen your search."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Merchant</th>
                <th>Category</th>
                <th>Account</th>
                <th>Date</th>
                <th>State</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((transaction) => (
                <tr key={transaction.id}>
                  <td className="font-medium">{transaction.merchant}</td>
                  <td>
                    <CategoryPicker
                      id={transaction.id}
                      category={transaction.category}
                      source={transaction.categorySource}
                      categories={CATEGORIES}
                    />
                  </td>
                  <td className="muted text-xs">
                    {transaction.accountName} ·· {transaction.accountMask}
                    <p className="text-[11px]">{transaction.institutionName}</p>
                  </td>
                  <td className="num muted text-xs">{transaction.date.slice(0, 10)}</td>
                  <td>
                    <span className={`pill ${transaction.pending ? "border-[#ecd9bd] bg-[#fdf7ec] text-[#8a6119]" : "border-[#cfe1d5] bg-[#eef6ef] text-[#0b6b5b]"}`}>
                      {transaction.pending ? "pending" : "posted"}
                    </span>
                  </td>
                  <td className={`num text-right font-semibold ${transaction.amount > 0 ? "text-[#0b6b5b]" : ""}`}>
                    {transaction.amount > 0 ? "+" : ""}{formatMoney(transaction.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={result.page} basePath="/transactions" params={baseParams} />
    </>
  );
}
