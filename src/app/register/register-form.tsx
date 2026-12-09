"use client";

import { useActionState } from "react";
import { register } from "./actions";

export default function RegisterForm() {
  const [state, formAction, isPending] = useActionState(register, {});

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input
        name="username"
        required
        minLength={3}
        maxLength={20}
        pattern="[A-Za-z0-9_]+"
        autoComplete="username"
        placeholder="Username"
        className="rounded border p-2"
      />

      <input
        name="password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        placeholder="Password (at least 8 characters)"
        className="rounded border p-2"
      />

      <input
        name="confirmPassword"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        placeholder="Confirm password"
        className="rounded border p-2"
      />

      {state.error && (
        <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded bg-indigo-600 p-2 text-white disabled:opacity-50"
      >
        {isPending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
