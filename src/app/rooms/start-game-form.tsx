"use client";

import { useActionState } from "react";
import { startRoom } from "./actions";

type StartGameFormProps = {
  roomCode: string;
  playerCount: number;
};

export default function StartGameForm({
  roomCode,
  playerCount,
}: StartGameFormProps) {
  const [state, formAction, isPending] = useActionState(startRoom, {});

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded border p-4">
      <input type="hidden" name="code" value={roomCode} />

      <p className="text-sm text-gray-600">
        {playerCount === 1
          ? "Only you are in the room so far. Players can't join after you start."
          : `${playerCount} players are in the room. Players can't join after you start.`}
      </p>

      {state.error && (
        <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded bg-green-600 p-3 font-medium text-white disabled:opacity-50"
      >
        {isPending ? "Starting…" : "Start game"}
      </button>
    </form>
  );
}
