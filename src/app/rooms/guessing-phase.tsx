"use client";

import { useCallback, useEffect, useState } from "react";
import PhotoSubmission from "./photo-submission";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

type Props = {
  roomId: string;
  roomCode: string;
  roomStatus: "waiting" | "playing" | "finished";
  assignmentPrompt: string | null;
};

type Option = { user_id: string; username: string };
type Reveal = {
  week_number: number;
  photo_owner_username: string;
  your_guess_username: string | null;
  submitted: boolean;
  correct: boolean;
};
type PhaseData = {
  phase: "waiting" | "submissions" | "guessing";
  week_number: number;
  submission_closes_at: string;
  week_ends_at: string;
  my_photo: {
    assigned: boolean;
    object_path?: string;
    guess_user_id?: string | null;
    options?: Option[];
  } | null;
  past_reveals: Reveal[];
};

const BUCKET = "room-submissions";
const formatTime = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function GuessingPhase({ roomId, roomCode, roomStatus, assignmentPrompt }: Props) {
  const [data, setData] = useState<PhaseData | null>(null);
  const [selectedGuess, setSelectedGuess] = useState("");
  const [dirty, setDirty] = useState(false);
  const [photoUrl, setPhotoUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const supabase = createBrowserSupabaseClient();
    const { data: result, error: loadError } = await supabase.rpc("get_room_guessing_phase", {
      p_code: roomCode,
    });
    if (loadError) {
      console.error("Loading guessing phase failed:", loadError.message);
      setError("Could not load the guessing phase.");
      return;
    }
    const next = result as unknown as PhaseData;
    setData(next);
    if (!dirty) setSelectedGuess(next.my_photo?.guess_user_id ?? "");

    const path = next.my_photo?.object_path;
    if (next.phase === "guessing" && path) {
      const { data: signed, error: signedError } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(path, 900);
      if (signedError) {
        console.error("Loading assigned photo failed:", signedError.message);
        setError("Could not load the picture assigned to you.");
      } else {
        setPhotoUrl(signed.signedUrl);
      }
    } else {
      setPhotoUrl("");
    }
  }, [roomCode, dirty]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (active) await load();
    };
    void run();
    const timer = window.setInterval(run, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [load]);

  async function saveGuess() {
    if (!data || !data.my_photo?.assigned || !selectedGuess || saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    const supabase = createBrowserSupabaseClient();
    const { error: saveError } = await supabase.rpc("submit_room_guess", {
      p_code: roomCode,
      p_week_number: data.week_number,
      p_guess_user_id: selectedGuess,
    });
    setSaving(false);
    if (saveError) {
      console.error("Saving guess failed:", saveError.message);
      setError("Could not save your guess. The guessing deadline may have passed.");
      return;
    }
    setDirty(false);
    setMessage("Guess saved. You can change it until the week ends; correctness stays hidden until then.");
    await load();
  }

  return (
    <div className="flex flex-col gap-5">
      {data?.phase === "waiting" && (
        <section className="rounded border p-4">
          <h2 className="font-semibold">Weekly photo phase</h2>
          <p className="text-sm text-gray-600">The host needs to start the game before photos can be submitted.</p>
        </section>
      )}

      {data?.phase === "submissions" && (
        <section className="flex flex-col gap-3 rounded border p-4">
          <h2 className="text-lg font-semibold">Photo submission phase</h2>
          <p>Photos must be submitted by {formatTime(data.submission_closes_at)}. Guessing opens then and lasts until {formatTime(data.week_ends_at)}.</p>
          {roomStatus !== "playing" ? (
            <p className="text-sm text-gray-600">Start the game before submitting a photo.</p>
          ) : !assignmentPrompt ? (
            <p className="text-sm text-gray-600">The weekly text prompt has not been submitted yet.</p>
          ) : (
            <PhotoSubmission roomId={roomId} roomCode={roomCode} weekNumber={data.week_number} />
          )}
        </section>
      )}

      {data?.phase === "guessing" && (
        <section className="flex flex-col gap-3 rounded border p-4">
          <h2 className="text-lg font-semibold">Guessing phase</h2>
          <p>Photo submissions are closed. Your guess is private until {formatTime(data.week_ends_at)}.</p>
          {data.my_photo?.assigned ? (
            <>
              {photoUrl && <img src={photoUrl} alt="Mystery photo assigned to you" className="max-h-96 max-w-full self-start rounded border object-contain" />}
              <p>Who took this picture? Each picture is assigned to only one guesser.</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Choose the photographer">
                {(data.my_photo.options ?? []).map((option) => (
                  <button
                    key={option.user_id}
                    type="button"
                    onClick={() => { setSelectedGuess(option.user_id); setDirty(true); setMessage(""); }}
                    aria-pressed={selectedGuess === option.user_id}
                    className={selectedGuess === option.user_id
                      ? "rounded-full bg-indigo-600 px-4 py-2 text-white"
                      : "rounded-full border px-4 py-2"}
                  >
                    {option.username}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!selectedGuess || saving}
                onClick={saveGuess}
                className="self-start rounded bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
              >
                {saving ? "Saving…" : data.my_photo.guess_user_id ? "Update guess" : "Submit guess"}
              </button>
              {data.my_photo.guess_user_id && !dirty && <p className="text-sm">Your guess is saved. It will not be marked right or wrong until the week ends.</p>}
            </>
          ) : (
            <p className="text-sm text-gray-600">No photo was assigned to you this week. Every submitted photo is still assigned to one eligible player.</p>
          )}
        </section>
      )}

      {data && data.past_reveals.length > 0 && (
        <section className="flex flex-col gap-2 rounded border p-4">
          <h2 className="text-lg font-semibold">Revealed guesses</h2>
          {data.past_reveals.map((result) => (
            <p key={result.week_number}>
              Week {result.week_number + 1}: {result.submitted
                ? result.correct
                  ? `Correct — ${result.photo_owner_username} took the picture.`
                  : `Not quite — ${result.photo_owner_username} took the picture.`
                : `No guess submitted; ${result.photo_owner_username} took the picture.`}
            </p>
          ))}
        </section>
      )}

      {error && <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm text-green-700">{message}</p>}
    </div>
  );
}