"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark, ShieldIcon } from "@/components/Icons";

type AuthFormProps = { mode: "login" | "register" };

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload =
      mode === "register"
        ? {
            name: String(form.get("name") ?? ""),
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
          }
        : {
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
          };

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const isRegister = mode === "register";

  return (
    <main className="flex min-h-screen">
      <section className="hidden w-1/2 flex-col justify-between bg-[#0c3c33] p-12 text-white lg:flex">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Ledgerline home">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#d9eede] text-[#0c3c33]">
            <LogoMark className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Ledgerline</span>
        </Link>
        <div className="max-w-md">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#9cc9b5]">
            A clearer picture of your money
          </p>
          <h2 className="text-4xl font-semibold leading-tight">
            Every account, every transaction, one honest view.
          </h2>
          <p className="mt-5 text-sm leading-7 text-[#c2ddd0]">
            Link accounts, sync activity, set budgets by category, and see where your
            money actually goes. All bank interactions here are simulated — no real
            credentials, no network calls.
          </p>
          <div className="mt-9 grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
            {[
              ["24", "institutions"],
              ["4", "demo users"],
              ["0", "real APIs"],
            ].map(([value, label]) => (
              <div key={label}>
                <p className="num text-2xl font-semibold">{value}</p>
                <p className="text-xs text-[#9cc9b5]">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-[#88b5a2]">
          Reference implementation · local data only
        </p>
      </section>

      <section className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0c3c33] text-white">
              <LogoMark className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold">Ledgerline</span>
          </div>

          <h1 className="text-3xl font-semibold">
            {isRegister ? "Create your account" : "Welcome back"}
          </h1>
          <p className="muted mt-2 text-sm">
            {isRegister
              ? "Start with a clean slate and your own category rules."
              : "Sign in to see your accounts and spending."}
          </p>

          <form onSubmit={submit} className="card mt-7 space-y-4 p-6">
            {isRegister && (
              <div>
                <label htmlFor="name" className="label">
                  Full name
                </label>
                <input
                  id="name"
                  name="name"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  className="input"
                  placeholder="Jordan Ellis"
                />
              </div>
            )}
            <div>
              <label htmlFor="email" className="label">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                className="input"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="label">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={isRegister ? 8 : 1}
                autoComplete={isRegister ? "new-password" : "current-password"}
                className="input"
                placeholder="At least 8 characters"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-[#fbeee9] px-3 py-2 text-sm text-[#9c3f1c]">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary w-full">
              {loading
                ? "Please wait…"
                : isRegister
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>

          <p className="muted mt-5 text-center text-sm">
            {isRegister ? "Already have an account? " : "New to Ledgerline? "}
            <Link
              href={isRegister ? "/login" : "/register"}
              className="font-semibold text-[#0b6b5b] hover:underline"
            >
              {isRegister ? "Sign in" : "Create one"}
            </Link>
          </p>

          {!isRegister && (
            <div className="card mt-7 flex gap-3 p-4">
              <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#0b6b5b]" />
              <div>
                <p className="text-sm font-semibold">Try a demo account</p>
                <p className="muted mt-1 text-xs">
                  <span className="num">alex@example.com</span> / password123 —
                  preloaded with linked accounts, transactions and budgets.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
