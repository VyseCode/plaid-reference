import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  AccountsIcon,
  BudgetsIcon,
  InsightsIcon,
  LogoMark,
  ShieldIcon,
  SyncIcon,
} from "@/components/Icons";

const features = [
  {
    icon: AccountsIcon,
    title: "Link institutions",
    text: "Connect checking, savings, credit and investment accounts from a simulated catalog of 24 institutions.",
  },
  {
    icon: SyncIcon,
    title: "Sync activity",
    text: "Generate dated merchant transactions with pending and posted states. Repeat syncs are idempotent.",
  },
  {
    icon: BudgetsIcon,
    title: "Budget by category",
    text: "Set monthly limits, watch progress against posted spend, and get flagged when a category runs over.",
  },
  {
    icon: InsightsIcon,
    title: "Read the signals",
    text: "Category breakdowns, six-month trends, top merchants and detected recurring charges — all local.",
  },
];

export default async function Home() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-[#dce3dc] bg-[#ffffffcc]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0c3c33] text-white">
              <LogoMark className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold tracking-tight">Ledgerline</span>
          </div>
          <nav className="flex items-center gap-2" aria-label="Primary">
            <Link href="/login" className="btn btn-ghost">
              Sign in
            </Link>
            <Link href="/register" className="btn btn-primary">
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 py-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#cfe1d5] bg-[#eef6ef] px-3 py-1 text-xs font-semibold text-[#0b6b5b]">
            <ShieldIcon className="h-4 w-4" />
            Reference implementation · simulated bank boundary
          </p>
          <h1 className="max-w-xl text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
            Your money, without the guesswork.
          </h1>
          <p className="muted mt-6 max-w-lg text-lg leading-8">
            Ledgerline brings linked accounts, transaction history, budgets and
            spending insight into one calm workspace. Everything is generated
            locally — no real bank, no real credentials.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/register" className="btn btn-primary px-5 py-3">
              Create a free account
            </Link>
            <Link href="/login" className="btn btn-ghost px-5 py-3">
              Use the demo account
            </Link>
          </div>
          <p className="muted mt-5 text-xs">
            Demo: <span className="num">alex@example.com</span> / password123
          </p>
        </div>

        <div className="card overflow-hidden shadow-[0_18px_50px_-30px_rgba(20,32,28,0.45)]">
          <div className="flex items-center justify-between border-b border-[#dce3dc] px-5 py-4">
            <div>
              <p className="muted text-xs font-semibold uppercase tracking-wider">
                This month
              </p>
              <p className="num mt-1 text-2xl font-semibold">$2,418.60 spent</p>
            </div>
            <span className="pill border-[#cfe1d5] bg-[#eef6ef] text-[#0b6b5b]">
              4 of 6 budgets on track
            </span>
          </div>
          <div className="space-y-4 p-5">
            {[
              ["Groceries", 78, "#3f7d63"],
              ["Dining", 104, "#c2703a"],
              ["Transport", 46, "#3d6d8e"],
              ["Shopping", 63, "#8a5a83"],
            ].map(([label, percent, color]) => (
              <div key={String(label)}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium">{label}</span>
                  <span className="num muted">{percent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#edf1ec]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.min(100, Number(percent))}%`,
                      background: String(color),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-[#dce3dc] bg-[#f8faf7] px-5 py-3 text-xs muted">
            Illustrative preview — sign in for live local data.
          </div>
        </div>
      </section>

      <section className="border-t border-[#dce3dc] bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div key={feature.title}>
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#eef6ef] text-[#0b6b5b]">
                <feature.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 font-semibold">{feature.title}</h2>
              <p className="muted mt-2 text-sm leading-6">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
