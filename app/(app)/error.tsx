"use client";

import Link from "next/link";
import { AlertIcon } from "@/components/Icons";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#fbeee9] text-[#c75b32]">
        <AlertIcon className="h-6 w-6" />
      </span>
      <h1 className="mt-4 text-xl font-semibold">We couldn&apos;t load this view</h1>
      <p className="muted mt-2 text-sm">
        Something went wrong while reading your data. You can try again or return to the overview.
      </p>
      {error.digest && <p className="muted mt-2 text-xs num">Reference: {error.digest}</p>}
      <div className="mt-6 flex justify-center gap-2">
        <button type="button" onClick={reset} className="btn btn-primary">Try again</button>
        <Link href="/dashboard" className="btn btn-ghost">Go to overview</Link>
      </div>
    </div>
  );
}
