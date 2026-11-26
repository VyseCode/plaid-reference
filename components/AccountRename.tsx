"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckIcon, EditIcon } from "@/components/Icons";

export function AccountRename({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/accounts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: value }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not rename");
        return;
      }
      setEditing(false);
      router.refresh();
    } catch {
      setError("Could not rename");
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="group inline-flex items-center gap-1.5 font-medium hover:text-[#0b6b5b]"
      >
        {name}
        <EditIcon className="h-3.5 w-3.5 text-[#9aa69f] group-hover:text-[#0b6b5b]" />
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <input
        aria-label={`Rename ${name}`}
        className="input w-44 py-1 text-sm"
        value={value}
        minLength={2}
        maxLength={80}
        onChange={(event) => setValue(event.target.value)}
      />
      <button type="button" onClick={save} disabled={busy} className="btn btn-primary px-2 py-1">
        <CheckIcon className="h-4 w-4" />
      </button>
      <button type="button" onClick={() => setEditing(false)} className="btn btn-ghost px-2 py-1 text-xs">
        Cancel
      </button>
      {error && <span className="text-xs text-[#c75b32]">{error}</span>}
    </div>
  );
}
