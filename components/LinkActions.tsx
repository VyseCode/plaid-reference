"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { InstitutionDTO, LinkDTO } from "@/lib/types";
import { LinkDialog } from "@/components/LinkDialog";
import { SyncIcon, UnlinkIcon } from "@/components/Icons";

export function LinkActions({
  link,
  institutions,
}: {
  link: LinkDTO;
  institutions: InstitutionDTO[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<"sync" | "unlink" | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function call(url: string, method: "POST" | "DELETE", kind: "sync" | "unlink") {
    setBusy(kind);
    setMessage("");
    setError("");
    try {
      const response = await fetch(url, { method });
      const data = (await response.json()) as {
        error?: string;
        added?: number;
        accountsAffected?: number;
      };
      if (!response.ok) {
        setError(data.error ?? "Request failed");
        return;
      }
      setMessage(
        kind === "sync"
          ? `Synced · ${data.added ?? 0} new transactions`
          : `Unlinked · ${data.accountsAffected ?? 0} accounts hidden`,
      );
      router.refresh();
    } catch {
      setError("Unable to reach the server.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {message && <span className="text-xs text-[#0b6b5b]">{message}</span>}
      {error && <span className="text-xs text-[#c75b32]">{error}</span>}
      {link.status === "needs_reconnect" ? (
        <LinkDialog
          mode="reconnect"
          linkId={link.id}
          institutionName={link.institutionName}
          institutions={institutions}
          compact
        />
      ) : (
        <button
          type="button"
          onClick={() => call(`/api/links/${link.id}/sync`, "POST", "sync")}
          disabled={busy !== null}
          className="btn btn-ghost px-2.5 py-1.5 text-xs"
        >
          <SyncIcon className="h-3.5 w-3.5" />
          {busy === "sync" ? "Syncing…" : "Sync"}
        </button>
      )}
      <button
        type="button"
        onClick={() => call(`/api/links/${link.id}`, "DELETE", "unlink")}
        disabled={busy !== null}
        className="btn btn-ghost px-2.5 py-1.5 text-xs text-[#c75b32]"
      >
        <UnlinkIcon className="h-3.5 w-3.5" />
        Unlink
      </button>
    </div>
  );
}
