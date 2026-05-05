"use client";

import type { BasicFormState } from "@/lib/actions";

export function ActionMessage({ state }: { state: BasicFormState }) {
  if (!state?.message) return null;

  return (
    <p className={`rounded-lg px-3 py-2 text-sm ${state.ok ? "bg-green-50 text-success" : "bg-red-50 text-danger"}`}>
      {state.message}
    </p>
  );
}
