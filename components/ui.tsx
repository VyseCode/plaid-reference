import Link from "next/link";
import type { ReactNode } from "react";
import type { PageInfo } from "@/lib/types";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/Icons";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#0b6b5b]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {description && <p className="muted mt-1.5 max-w-2xl text-sm">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "positive" | "negative";
}) {
  const color =
    tone === "positive"
      ? "text-[#0b6b5b]"
      : tone === "negative"
        ? "text-[#c75b32]"
        : "text-[#14201c]";
  return (
    <div className="card p-5">
      <p className="muted text-xs font-semibold uppercase tracking-wider">{label}</p>
      <p className={`num mt-3 text-2xl font-semibold ${color}`}>{value}</p>
      {hint && <p className="muted mt-1.5 text-xs">{hint}</p>}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eef6ef] text-[#0b6b5b]">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M7 10h4M7 14h7" strokeLinecap="round" />
        </svg>
      </div>
      <h2 className="mt-4 font-semibold">{title}</h2>
      <p className="muted mt-1.5 max-w-sm text-sm">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Pagination({
  page,
  basePath,
  params = {},
}: {
  page: PageInfo;
  basePath: string;
  params?: Record<string, string>;
}) {
  const build = (target: number) => {
    const query = new URLSearchParams(params);
    query.set("page", String(target));
    return `${basePath}?${query.toString()}`;
  };
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="muted text-xs">
        Page {page.page} of {page.totalPages} · {page.total} results
      </p>
      <div className="flex items-center gap-2">
        {page.page > 1 ? (
          <Link href={build(page.page - 1)} className="btn btn-ghost px-3 py-1.5" aria-label="Previous page">
            <ChevronLeftIcon className="h-4 w-4" />
            Previous
          </Link>
        ) : (
          <span className="btn btn-ghost px-3 py-1.5 opacity-40" aria-disabled="true">
            <ChevronLeftIcon className="h-4 w-4" />
            Previous
          </span>
        )}
        {page.hasMore ? (
          <Link href={build(page.page + 1)} className="btn btn-ghost px-3 py-1.5" aria-label="Next page">
            Next
            <ChevronRightIcon className="h-4 w-4" />
          </Link>
        ) : (
          <span className="btn btn-ghost px-3 py-1.5 opacity-40" aria-disabled="true">
            Next
            <ChevronRightIcon className="h-4 w-4" />
          </span>
        )}
      </div>
    </div>
  );
}

export function CategoryBadge({ category }: { category: string }) {
  return <span className="pill bg-[#f3f6f2]">{category}</span>;
}

export function ProgressBar({
  percent,
  tone = "ok",
}: {
  percent: number;
  tone?: "ok" | "warning" | "exceeded";
}) {
  const color =
    tone === "exceeded" ? "#c75b32" : tone === "warning" ? "#a8791c" : "#0b6b5b";
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-[#edf1ec]"
      role="progressbar"
      aria-valuenow={Math.min(100, percent)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full"
        style={{ width: `${Math.min(100, percent)}%`, background: color }}
      />
    </div>
  );
}

export function MonthNav({ month }: { month: string }) {
  const shift = (delta: number) => {
    const [year, number] = month.split("-").map(Number);
    const date = new Date(Date.UTC(year, number - 1 + delta, 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  };
  const previous = shift(-1);
  const next = shift(1);
  const label = new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <div className="flex items-center gap-2">
      <Link href={`?month=${previous}`} className="btn btn-ghost px-2.5 py-1.5" aria-label="Previous month">
        <ChevronLeftIcon className="h-4 w-4" />
      </Link>
      <span className="num min-w-[7.5rem] text-center text-sm font-semibold">{label}</span>
      <Link href={`?month=${next}`} className="btn btn-ghost px-2.5 py-1.5" aria-label="Next month">
        <ChevronRightIcon className="h-4 w-4" />
      </Link>
    </div>
  );
}
