"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BudgetDTO } from "@/lib/types";
import { CheckIcon, EditIcon, PlusIcon, TrashIcon } from "@/components/Icons";

export function BudgetManager({
  categories,
  month,
  budgets,
}: {
  categories: string[];
  month: string;
  budgets: BudgetDTO[];
}) {
  const router = useRouter();
  const [category, setCategory] = useState(categories[0] ?? "");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");

  const remaining = categories.filter(
    (item) => !budgets.some((budget) => budget.category === item),
  );

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, month, amount: Number(amount) }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not create budget");
        return;
      }
      setAmount("");
      router.refresh();
    } catch {
      setError("Could not create budget");
    } finally {
      setBusy(false);
    }
  }

  async function update(budget: BudgetDTO) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/budgets/${budget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(editAmount) }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Could not update budget");
        return;
      }
      setEditing(null);
      router.refresh();
    } catch {
      setError("Could not update budget");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/budgets/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Could not delete budget");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not delete budget");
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

      {budgets.map((budget) => (
        <div key={budget.id} className="card flex flex-wrap items-center gap-4 p-4">
          <div className="min-w-[8rem] flex-1">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold">{budget.category}</span>
              <span className="num text-sm">
                ${(budget.spentCents / 100).toFixed(2)} / ${(budget.limitCents / 100).toFixed(2)}
              </span>
            </div>
            <p className="muted mt-0.5 text-xs">
              {budget.percent}% used · {budget.status === "exceeded" ? "over limit" : `${(budget.remainingCents / 100).toFixed(2)} left`}
            </p>
          </div>
          {editing === budget.id ? (
            <div className="flex items-center gap-2">
              <input
                aria-label={`New limit for ${budget.category}`}
                className="input w-28"
                type="number"
                min="1"
                step="0.01"
                value={editAmount}
                onChange={(event) => setEditAmount(event.target.value)}
              />
              <button type="button" disabled={busy} onClick={() => update(budget)} className="btn btn-primary px-2.5 py-1.5">
                <CheckIcon className="h-4 w-4" /> Save
              </button>
              <button type="button" onClick={() => setEditing(null)} className="btn btn-ghost px-2.5 py-1.5">
                Cancel
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setEditing(budget.id);
                  setEditAmount((budget.limitCents / 100).toFixed(2));
                }}
                className="btn btn-ghost px-2 py-1.5"
                aria-label={`Edit ${budget.category} budget`}
              >
                <EditIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => remove(budget.id)}
                disabled={busy}
                className="btn btn-ghost px-2 py-1.5 text-[#c75b32]"
                aria-label={`Delete ${budget.category} budget`}
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      ))}

      <form onSubmit={create} className="card mt-4 flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[10rem] flex-1">
          <label htmlFor="budget-category" className="label">Category</label>
          <select id="budget-category" className="input" value={category} onChange={(event) => setCategory(event.target.value)}>
            {(remaining.length ? remaining : categories).map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="w-32">
          <label htmlFor="budget-amount" className="label">Monthly limit ($)</label>
          <input
            id="budget-amount"
            className="input num"
            type="number"
            min="1"
            step="0.01"
            required
            placeholder="250.00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>
        <button type="submit" disabled={busy || remaining.length === 0} className="btn btn-primary">
          <PlusIcon className="h-4 w-4" />
          {busy ? "Saving…" : "Add budget"}
        </button>
      </form>
      {remaining.length === 0 && (
        <p className="muted mt-2 text-xs">Every category already has a budget for this month.</p>
      )}
    </div>
  );
}
