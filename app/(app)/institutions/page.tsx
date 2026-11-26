import Link from "next/link";
import { listInstitutions } from "@/lib/queries";
import { LinkDialog } from "@/components/LinkDialog";
import { EmptyState, PageHeader, Pagination } from "@/components/ui";

export default async function InstitutionsPage(props: PageProps<"/institutions">) {
  const searchParams = await props.searchParams;
  const page = Number(searchParams.page ?? 1) || 1;
  const limit = Math.min(Math.max(Number(searchParams.limit ?? 12) || 12, 1), 100);
  const q = typeof searchParams.q === "string" ? searchParams.q : "";
  const type = typeof searchParams.type === "string" ? searchParams.type : "";
  const result = await listInstitutions({ q, type, page, limit });
  const baseParams: Record<string, string> = {};
  if (q) baseParams.q = q;
  if (type) baseParams.type = type;
  if (limit !== 12) baseParams.limit = String(limit);

  return (
    <>
      <PageHeader
        eyebrow="Simulated catalog"
        title="Institutions"
        description="Pick an institution to open a simulated connection. No real credentials are stored and no external API is contacted."
      />

      <form method="get" className="card mb-5 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[12rem] flex-1">
          <label htmlFor="inst-q" className="label">Search by name</label>
          <input id="inst-q" name="q" className="input" defaultValue={q} placeholder="Northstar" />
        </div>
        <div className="w-48">
          <label htmlFor="inst-type" className="label">Type</label>
          <select id="inst-type" name="type" className="input" defaultValue={type}>
            <option value="">All types</option>
            {["bank", "credit_union", "card_issuer", "brokerage"].map((item) => (
              <option key={item} value={item}>{item.replace("_", " ")}</option>
            ))}
          </select>
        </div>
        <div className="w-24">
          <label htmlFor="inst-limit" className="label">Per page</label>
          <select id="inst-limit" name="limit" className="input" defaultValue={String(limit)}>
            {[6, 12, 24, 50, 100].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        <button type="submit" className="btn btn-primary">Search</button>
        {(q || type) && <Link href="/institutions" className="btn btn-ghost">Clear</Link>}
      </form>

      {result.items.length === 0 ? (
        <EmptyState title="No institutions found" text="Try a different name or type — the catalog contains 24 simulated institutions." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {result.items.map((institution) => (
            <div key={institution.slug} className="card flex flex-col p-5">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                  style={{ background: institution.primaryColor }}
                >
                  {institution.initials}
                </span>
                <div>
                  <h2 className="font-semibold">{institution.name}</h2>
                  <p className="muted text-xs">{institution.type.replace("_", " ")} · {institution.country}</p>
                </div>
              </div>
              <p className="muted mt-4 text-xs">Provides</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {institution.capabilities.map((capability) => (
                  <span key={capability} className="pill bg-[#f3f6f2]">{capability}</span>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-[#eef1ed] pt-4">
                <span className="muted text-xs num">/{institution.slug}</span>
                <LinkDialog institutions={[institution]} compact />
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={result.page} basePath="/institutions" params={baseParams} />
    </>
  );
}
