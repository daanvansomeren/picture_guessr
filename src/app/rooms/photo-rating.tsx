'use client';

import { useCallback, useEffect, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

const BUCKET = "room-submissions";

type RatingData = {
  phase: "not_open" | "rating";
  eligible?: boolean;
  completed?: boolean;
  week_number?: number;
  deadline_at?: string;
  champion_id?: string;
  champion_path?: string;
  challenger_id?: string;
  challenger_path?: string;
  final_photo_path?: string | null;
  comparisons_done?: number;
  comparisons_total?: number;
};

export default function PhotoRating({ roomCode }: { roomCode: string }) {
  const [data, setData] = useState<RatingData | null>(null);
  const [championUrl, setChampionUrl] = useState("");
  const [challengerUrl, setChallengerUrl] = useState("");
  const [finalUrl, setFinalUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const supabase = createBrowserSupabaseClient();
    const { data: result, error: rpcError } = await supabase.rpc("get_my_photo_rating", {
      p_code: roomCode,
    });
    if (rpcError) {
      console.error("Loading photo rating failed:", rpcError.message);
      setError("Could not load the photo rating.");
      return;
    }

    const next = result as unknown as RatingData;
    setData(next);
    setError("");

    async function signed(path?: string | null) {
      if (!path) return "";
      const { data: link, error: linkError } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(path, 900);
      if (linkError) throw linkError;
      return link.signedUrl;
    }

    try {
      if (next.completed) {
        setFinalUrl(await signed(next.final_photo_path));
        setChampionUrl("");
        setChallengerUrl("");
      } else if (next.eligible) {
        const [left, right] = await Promise.all([
          signed(next.champion_path),
          signed(next.challenger_path),
        ]);
        setChampionUrl(left);
        setChallengerUrl(right);
        setFinalUrl("");
      } else {
        setChampionUrl("");
        setChallengerUrl("");
        setFinalUrl("");
      }
    } catch (e) {
      console.error("Creating photo preview URL failed:", e);
      setError("Could not load the pictures for your rating.");
    }
  }, [roomCode]);

  useEffect(() => {
    let active = true;
    const run = async () => { if (active) await load(); };
    void run();
    const timer = window.setInterval(run, 20000);
    return () => { active = false; window.clearInterval(timer); };
  }, [load]);

  async function choose(photoOwnerId: string) {
    if (data?.week_number == null || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    const supabase = createBrowserSupabaseClient();
    const { error: voteError } = await supabase.rpc("advance_room_photo_rating", {
      p_code: roomCode,
      p_week_number: data.week_number,
      p_selected_photo_owner_id: photoOwnerId,
    });
    setBusy(false);
    if (voteError) {
      console.error("Saving photo comparison failed:", voteError.message);
      setError("Could not save that choice. The rating deadline may have passed.");
      return;
    }
    setMessage("Choice saved.");
    await load();
  }

  if (!data || data.phase === "not_open") return null;

  const deadline = data.deadline_at
    ? new Date(data.deadline_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "";

  return (
    <section className="flex flex-col gap-4 rounded border p-4">
      <h2 className="text-lg font-semibold">King-of-the-Hill photo rating</h2>
      <p>Choose the better picture. The winner stays to face the next one. Your own photo is excluded.</p>
      {deadline && <p className="text-sm text-gray-600">Finish by {deadline}.</p>}

      {!data.eligible && <p>No other photos were available for you to rate, so no penalty applies.</p>}

      {data.eligible && data.completed && (
        <>
          {finalUrl && <img src={finalUrl} alt="Your final selected picture" className="max-h-96 max-w-full self-start rounded border object-contain" />}
          <p>Your vote is recorded. The placement results and points are finalized when the rating period ends.</p>
        </>
      )}

      {data.eligible && !data.completed && (
        <>
          <p className="text-sm">Compared {data.comparisons_done ?? 0} of {data.comparisons_total ?? 0} challengers.</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { id: data.champion_id, url: championUrl, label: "Current champion" },
              { id: data.challenger_id, url: challengerUrl, label: "New challenger" },
            ].map((photo) => photo.id && (
              <button
                key={photo.id}
                type="button"
                disabled={busy || !photo.url}
                onClick={() => choose(photo.id!)}
                className="flex flex-col gap-2 rounded border p-3 text-left hover:border-indigo-500 disabled:opacity-50"
              >
                <span className="font-medium">{photo.label} — choose this picture</span>
                {photo.url && <img src={photo.url} alt={photo.label} className="max-h-80 w-full rounded object-contain" />}
              </button>
            ))}
          </div>
          {busy && <p className="text-sm">Saving choice…</p>}
        </>
      )}

      {error && <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm text-green-700">{message}</p>}
    </section>
  );
}