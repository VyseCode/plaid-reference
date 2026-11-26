import Link from "next/link";
import { getSession } from "@/lib/auth";
import { listAccounts, listInstitutions, listLinks } from "@/lib/queries";
import { formatMoney } from "@/lib/finance";
import { LinkActions } from "@/components/LinkActions";
import { LinkDialog } from "@/components/LinkDialog";
import { AccountRename } from "@/components/AccountRename";
import { EmptyState, PageHeader, Pagination } from "@/components/ui";

export default async function AccountsPage(props: PageProps<"/accounts">) {
  const searchParams = await props.searchParams;
  const page = Number(searchParams.page ?? 1) || 1;
  const limit = Math.min(Math.max(Number(searchParams.limit ?? 12) || 12, 1), 100);
  const q = typeof searchParams.q === "string" ? searchParams.q : "";
  const type = typeof searchParams.type === "string" ? searchParams.type : "";
  const status = typeof searchParams.status === "string" ? searchParams.status : "";
  const session = await getSession();
  const userId = session?.userId ?? "";

  const [result, institutions, links] = await Promise.all([
    listAccounts(userId, { q, type, status, page, limit }),
    listInstitutions({ page: 1, limit: 24 }),
    listLinks(userId),
  ]);

  const baseParams: Record<string, string> = {};
  if (q) baseParams.q = q;
  if (type) baseParams.type = type;
  if (status) baseParams.status = status;
  if (limit !== 12) baseParams.limit = String(limit);

  const totalBalance = result.items.reduce((sum, item) => sum + item.balance, 0);

  return (
    <>
      <PageHeader
        eyebrow="Connected accounts"
        title="Accounts"
        description="Balances and details from your linked institutions. Nicknames are yours to change; balances refresh on sync."
        actions={<LinkDialog institutions={institutions.items} />}
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wider">Accounts shown</p>
          <p className="num mt-2 text-xl font-semibold">{result.page.total}</p>
        </div>
        <div className="card p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wider">Balance on this page</p>
          <p className={`num mt-2 text-xl font-semibold ${totalBalance < 0 ? "text-[#c75b32]" : ""}`}>
            {formatMoney(totalBalance)}
          </p>
        </div>
        <div className="card p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wider">Connections</p>
          <p className="num mt-2 text-xl font-semibold">{links.length}</p>
        </div>
      </div>

      <form method="get" className="card mb-5 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[12rem] flex-1">
          <label htmlFor="account-search" className="label">Search by name</label>
          <input id="account-search" name="q" className="input" defaultValue={q} placeholder="Everyday Checking" />
        </div>
        <div className="w-40">
          <label htmlFor="account-type" className="label">Type</label>
          <select id="account-type" name="type" className="input" defaultValue={type}>
            <option value="">All types</option>
            {["checking", "savings", "credit", "investment"].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="w-36">
          <label htmlFor="account-status" className="label">Status</label>
          <select id="account-status" name="status" className="input" defaultValue={status}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="unlinked">Unlinked</option>
          </select>
        </div>
        <div className="w-24">
          <label htmlFor="account-limit" className="label">Per page</label>
          <select id="account-limit" name="limit" className="input" defaultValue={String(limit)}>
            {[6, 12, 24, 50, 100].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        <button type="submit" className="btn btn-primary">Apply filters</button>
        {(q || type || status) && <Link href="/accounts" className="btn btn-ghost">Clear</Link>}
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title="No accounts match"
          text="Try a different filter, or link an institution to bring accounts into Ledgerline."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Account</th>
                <th>Institution</th>
                <th>Type</th>
                <th className="text-right">Balance</th>
                <th className="text-right">Available</th>
                <th>Last sync</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((account) => (
                <tr key={account.id}>
                  <td>
                    <AccountRename id={account.id} name={account.name} />
                    <p className="muted text-xs num">···· {account.mask}</p>
                  </td>
                  <td>
                    <span className="flex items-center gap-2">
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded text-[10px] font-bold text-white"
                        style={{ background: account.institutionColor }}
                      >
                        {account.initials}
                      </span>
                      {account.institutionName}
                    </span>
                  </td>
                  <td>
                    <span className="pill bg-[#f3f6f2]">{account.type}</span>
                    {account.status === "unlinked" && (
                      <span className="pill ml-1 border-[#ecd9bd] bg-[#fdf7ec] text-[#8a6119]">unlinked</span>
                    )}
                  </td>
                  <td className={`num text-right font-semibold ${account.balance < 0 ? "text-[#c75b32]" : ""}`}>
                    {formatMoney(account.balance)}
                  </td>
                  <td className="num muted text-right">{formatMoney(account.availableBalance)}</td>
                  <td className="muted text-xs num">{account.lastSyncedAt?.slice(0, 10) ?? "never"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={result.page} basePath="/accounts" params={baseParams} />

      <section className="mt-8">
        <h2 className="mb-3 font-semibold">Institution connections</h2>
        <div className="card divide-y divide-[#eef1ed]">
          {links.map((link) => (
            <div key={link.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium">{link.institutionName}</p>
                <p className="muted text-xs">
                  {link.status.replace("_", " ")} · {link.accountCount} accounts · last sync {link.lastSyncedAt?.slice(0, 10) ?? "never"}
                </p>
              </div>
              <LinkActions link={link} institutions={institutions.items} />
            </div>
          ))}
          {links.length === 0 && <p className="muted p-4 text-sm">No connections yet.</p>}
        </div>
      </section>
    </>
  );
}
