"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { InstitutionDTO } from "@/lib/types";
import { CloseIcon, PlusIcon, SyncIcon } from "@/components/Icons";

type LinkDialogProps = {
  institutions: InstitutionDTO[];
  mode?: "create" | "reconnect";
  linkId?: string;
  institutionName?: string;
  compact?: boolean;
};

export function LinkDialog({
  institutions,
  mode = "create",
  linkId,
  institutionName,
  compact = false,
}: LinkDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [slug, setSlug] = useState(institutions[0]?.slug ?? "");
  const [username, setUsername] = useState("demo-user");
  const [password, setPassword] = useState("demo-pass");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const url = mode === "create" ? "/api/links" : `/api/links/${linkId}/reconnect`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(mode === "create" ? { institutionSlug: slug } : {}),
          credentials: { username, password },
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to connect. Please try again.");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={compact ? "btn btn-ghost px-2.5 py-1.5 text-xs" : "btn btn-primary"}
      >
        {mode === "create" ? <PlusIcon className="h-4 w-4" /> : <SyncIcon className="h-4 w-4" />}
        {mode === "create" ? "Link institution" : "Reconnect"}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close dialog"
            className="absolute inset-0 bg-[#14201c]/45"
            onClick={() => setOpen(false)}
          />
          <div className="card relative w-full max-w-md p-6 shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="link-dialog-title">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-lg p-1.5 hover:bg-[#f0f4ef]"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
            <h2 id="link-dialog-title" className="text-xl font-semibold">
              {mode === "create" ? "Link an institution" : "Reconnect institution"}
            </h2>
            <p className="muted mt-1.5 text-sm">
              {mode === "create"
                ? "Choose a simulated institution. Any credentials work — nothing is sent anywhere."
                : `Renew the simulated connection to ${institutionName ?? "this institution"}.`}
            </p>

            <form onSubmit={submit} className="mt-5 space-y-4">
              {mode === "create" && (
                <div>
                  <label htmlFor="institution" className="label">Institution</label>
                  <select
                    id="institution"
                    className="input"
                    value={slug}
                    onChange={(event) => setSlug(event.target.value)}
                    required
                  >
                    {institutions.map((item) => (
                      <option key={item.slug} value={item.slug}>
                        {item.name} · {item.type.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label htmlFor="sim-username" className="label">Simulated username</label>
                <input
                  id="sim-username"
                  className="input"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                  minLength={3}
                />
              </div>
              <div>
                <label htmlFor="sim-password" className="label">Simulated password</label>
                <input
                  id="sim-password"
                  type="password"
                  className="input"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={3}
                />
                <p className="muted mt-1.5 text-xs">
                  Tip: type “error” as the username to test a rejected connection.
                </p>
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-[#fbeee9] px-3 py-2 text-sm text-[#9c3f1c]">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost">
                  Cancel
                </button>
                <button type="submit" disabled={busy} className="btn btn-primary">
                  {busy ? "Working…" : mode === "create" ? "Connect" : "Reconnect"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
