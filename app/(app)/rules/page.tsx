import { getSession } from "@/lib/auth";
import { listRules } from "@/lib/queries";
import { CATEGORIES } from "@/data/generator.mjs";
import { RuleManager } from "@/components/RuleManager";
import { PageHeader } from "@/components/ui";

export default async function RulesPage() {
  const session = await getSession();
  const rules = await listRules(session?.userId ?? "");
  const active = rules.filter((rule) => rule.enabled).length;

  return (
    <>
      <PageHeader
        eyebrow="Categorization"
        title="Category rules"
        description="Merchant keywords are matched case-insensitively; the highest-priority match wins. User recategorizations always override rules."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wider">Total rules</p>
          <p className="num mt-2 text-xl font-semibold">{rules.length}</p>
        </div>
        <div className="card p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wider">Active</p>
          <p className="num mt-2 text-xl font-semibold text-[#0b6b5b]">{active}</p>
        </div>
        <div className="card p-4">
          <p className="muted text-xs font-semibold uppercase tracking-wider">Categories</p>
          <p className="num mt-2 text-xl font-semibold">{new Set(rules.map((rule) => rule.category)).size}</p>
        </div>
      </div>

      <RuleManager rules={rules} categories={CATEGORIES} />
    </>
  );
}
