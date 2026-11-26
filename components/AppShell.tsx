"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  AccountsIcon,
  BudgetsIcon,
  CloseIcon,
  DashboardIcon,
  InsightsIcon,
  InstitutionsIcon,
  LogoMark,
  LogoutIcon,
  MenuIcon,
  RulesIcon,
  TransactionsIcon,
} from "@/components/Icons";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: DashboardIcon },
  { href: "/accounts", label: "Accounts", icon: AccountsIcon },
  { href: "/transactions", label: "Transactions", icon: TransactionsIcon },
  { href: "/budgets", label: "Budgets", icon: BudgetsIcon },
  { href: "/insights", label: "Insights", icon: InsightsIcon },
  { href: "/institutions", label: "Institutions", icon: InstitutionsIcon },
  { href: "/rules", label: "Rules", icon: RulesIcon },
];

export function AppShell({
  name,
  email,
  children,
}: {
  name: string;
  email: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const links = (
    <nav aria-label="Sections" className="mt-7 space-y-1">
      {navigation.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-[#e6f1e9] text-[#0b6b5b]"
                : "text-[#52635b] hover:bg-[#f0f4ef] hover:text-[#14201c]"
            }`}
          >
            <item.icon className="h-[18px] w-[18px]" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0c3c33] text-white">
          <LogoMark className="h-5 w-5" />
        </span>
        <span className="text-lg font-semibold tracking-tight">Ledgerline</span>
      </div>
      <div className="mx-5 border-t border-[#dce3dc]" />
      {links}
      <div className="mt-auto border-t border-[#dce3dc] p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dcebe1] text-sm font-semibold text-[#0b6b5b]">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="num truncate text-xs muted">{email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            aria-label="Sign out"
            title="Sign out"
            className="rounded-lg p-2 text-[#62706a] hover:bg-[#f0f4ef] hover:text-[#14201c]"
          >
            <LogoutIcon className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-[#dce3dc] bg-white lg:block">
        {sidebarContent}
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-[#14201c]/40"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 rounded-lg p-2 hover:bg-[#f0f4ef]"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:ml-60">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#dce3dc] bg-[#f4f6f2]/95 px-5 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
            className="rounded-lg border border-[#dce3dc] bg-white p-2"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
          <span className="font-semibold tracking-tight">Ledgerline</span>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            aria-label="Sign out"
            className="rounded-lg border border-[#dce3dc] bg-white p-2"
          >
            <LogoutIcon className="h-5 w-5" />
          </button>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
