"use client";

import { useActionState } from "react";
import { submitWeeklyAssignment } from "./actions";

type AssignmentFormProps = {
  roomCode: string;
  weekNumber: number;
};

export default function AssignmentForm({ roomCode, weekNumber }: AssignmentFormProps) {
  const [state, formAction, isPending] = useActionState(submitWeeklyAssignment, {});

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded border p-4">
      <input type="hidden" name="code" value={roomCode} />
      <input type="hidden" name="weekNumber" value={weekNumber} />

      <label htmlFor={`prompt-${weekNumber}`} className="font-medium">
        Your assignment prompt
      </label>
      <textarea
        id={`prompt-${weekNumber}`}
        name="prompt"
        required
        minLength={1}
        maxLength={300}
        rows={3}
        placeholder="For example: Take a photo of something red."
        className="rounded border p-2"
      />
      <p className="text-xs text-gray-600">Maximum 300 characters. You can submit this only once.</p>

      {state.error && (
        <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="self-start rounded bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        {isPending ? "Submitting…" : "Submit assignment"}
      </button>
    </form>
  );
}
