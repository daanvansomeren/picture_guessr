"use client";

import { useActionState } from "react";
import { joinRoom } from "./actions";

type JoinRoomFormProps = {
  roomCode?: string;
};

export default function JoinRoomForm({ roomCode }: JoinRoomFormProps) {
  const [state, formAction, isPending] = useActionState(joinRoom, {});

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {roomCode ? (
        <>
          <input type="hidden" name="code" value={roomCode} />
          <p>Join room <strong>{roomCode}</strong>?</p>
        </>
      ) : (
        <input
          name="code"
          required
          minLength={6}
          maxLength={6}
          pattern="[A-Fa-f0-9]{6}"
          autoComplete="off"
          placeholder="Room code, e.g. A1B2C3"
          aria-label="Room code"
          className="rounded border p-2 uppercase"
        />
      )}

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
        {isPending ? "Joining room…" : "Join room"}
      </button>
    </form>
  );
}
