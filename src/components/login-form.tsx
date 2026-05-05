"use client";

import { useActionState } from "react";
import { LogIn } from "lucide-react";
import { loginAction } from "@/lib/actions";

export function LoginForm() {
  const [state, action, isPending] = useActionState(loginAction, null);

  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="text-sm font-medium text-ink" htmlFor="email">
          Email
        </label>
        <input
          autoComplete="email"
          className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          defaultValue="coach@example.com"
          id="email"
          name="email"
          type="email"
        />
      </div>
      <div>
        <label className="text-sm font-medium text-ink" htmlFor="password">
          Password
        </label>
        <input
          autoComplete="current-password"
          className="mt-2 w-full rounded-lg border border-line bg-white px-3 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          defaultValue="password123"
          id="password"
          name="password"
          type="password"
        />
      </div>
      {state?.message ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">{state.message}</p> : null}
      <button
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-3 font-semibold text-white transition hover:bg-brandDark disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        type="submit"
      >
        <LogIn size={18} aria-hidden />
        {isPending ? "Signing in" : "Sign in"}
      </button>
    </form>
  );
}
