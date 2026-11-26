"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckIcon, EditIcon } from "@/components/Icons";

export function CategoryPicker({
  id,
  category,
  source,
  categories,
}: {
  id: string;
  category: string;
  source: "rule" | "user";
  categories: string[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(category);
  const [applyToHistory, setApplyToHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/transactions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: value, applyToHistory }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Could not save");
        return;
      }
      setEditing(false);
      router.refresh();
    } catch {
      setError("Could not save");
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="group inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs hover:bg-[#f0f4ef]"
        title={source === "user" ? "Set by you" : "Set by a rule"}
      >
        <span className="pill bg-[#f3f6f2]">{category}</span>
        <EditIcon className="h-3.5 w-3.5 text-[#8b928d] group-hover:text-[#0b6b5b]" />
      </button>
    );
  }

  return (
    <div className="min-w-[13rem] space-y-1.5">
      <select className="input py-1 text-xs" value={value} onChange={(event) => setValue(event.target.value)}>
        {categories.map((item) => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>
      <label className="flex items-center gap-1.5 text-[11px] muted">
        <input
          type="checkbox"
          checked={applyToHistory}
          onChange={(event) => setApplyToHistory(event.target.checked)}
        />
        Apply to all from this merchant
      </label>
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={save} disabled={busy} className="btn btn-primary px-2 py-1 text-xs">
          <CheckIcon className="h-3.5 w-3.5" />
          {busy ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={() => setEditing(false)} className="btn btn-ghost px-2 py-1 text-xs">
          Cancel
        </button>
        {error && <span className="text-[11px] text-[#c75b32]">{error}</span>}
      </div>
    </div>
  );
}
