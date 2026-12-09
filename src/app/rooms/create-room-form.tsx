"use client";

import { useActionState } from "react";
import { createRoom } from "./actions";

export default function CreateRoomForm() {
  const [state, formAction, isPending] = useActionState(createRoom, {});

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {state.error && (
        <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded bg-indigo-600 p-3 font-medium text-white disabled:opacity-50"
      >
        {isPending ? "Creating room…" : "Create room"}
      </button>
    </form>
  );
}
