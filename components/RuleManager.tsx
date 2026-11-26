"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { RuleDTO } from "@/lib/types";
import { CheckIcon, PlusIcon, TrashIcon } from "@/components/Icons";

export function RuleManager({
  rules,
  categories,
}: {
  rules: RuleDTO[];
  categories: string[];
}) {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState(categories[0] ?? "");
  const [priority, setPriority] = useState(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword, category, priority }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not create rule");
        return;
      }
      setKeyword("");
      router.refresh();
    } catch {
      setError("Could not create rule");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(rule: RuleDTO) {
    setBusy(true);
    try {
      await fetch(`/api/rules/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !rule.enabled }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    try {
      await fetch(`/api/rules/${id}`, { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-[#fbeee9] px-3 py-2 text-sm text-[#9c3f1c]">
          {error}
        </p>
      )}
      <form onSubmit={create} className="card flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[10rem] flex-1">
          <label htmlFor="rule-keyword" className="label">Merchant keyword</label>
          <input
            id="rule-keyword"
            className="input"
            required
            minLength={2}
            maxLength={60}
            placeholder="e.g. corner market"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </div>
        <div className="w-40">
          <label htmlFor="rule-category" className="label">Category</label>
          <select id="rule-category" className="input" value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <div className="w-24">
          <label htmlFor="rule-priority" className="label">Priority</label>
          <input
            id="rule-priority"
            className="input num"
            type="number"
            min={0}
            max={100}
            value={priority}
            onChange={(event) => setPriority(Number(event.target.value))}
          />
        </div>
        <button type="submit" disabled={busy} className="btn btn-primary">
          <PlusIcon className="h-4 w-4" />
          Add rule
        </button>
      </form>

      <div className="card mt-5 overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th>Keyword</th>
              <th>Category</th>
              <th>Priority</th>
              <th>State</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id}>
                <td className="font-medium">{rule.keyword}</td>
                <td>{rule.category}</td>
                <td className="num">{rule.priority}</td>
                <td>
                  <span className={`pill ${rule.enabled ? "border-[#cfe1d5] bg-[#eef6ef] text-[#0b6b5b]" : ""}`}>
                    {rule.enabled ? "Active" : "Paused"}
                  </span>
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => toggle(rule)}
                      disabled={busy}
                      className="btn btn-ghost px-2 py-1"
                      aria-label={`${rule.enabled ? "Pause" : "Enable"} ${rule.keyword}`}
                    >
                      <CheckIcon className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(rule.id)}
                      disabled={busy}
                      className="btn btn-ghost px-2 py-1 text-[#c75b32]"
                      aria-label={`Delete ${rule.keyword}`}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
