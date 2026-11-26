import Link from "next/link";
import { LogoMark } from "@/components/Icons";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-5 py-20 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eef6ef] text-[#0b6b5b]">
        <LogoMark className="h-6 w-6" />
      </span>
      <p className="num mt-6 text-sm font-semibold text-[#0b6b5b]">404</p>
      <h1 className="mt-2 text-2xl font-semibold">This page isn&apos;t on the ledger</h1>
      <p className="muted mt-2 max-w-sm text-sm">
        The address may have changed, or the record you were looking for no longer exists.
      </p>
      <Link href="/dashboard" className="btn btn-primary mt-6">Back to overview</Link>
    </main>
  );
}
