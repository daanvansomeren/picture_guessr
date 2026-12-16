"use client";

import { useCallback, useEffect, useState } from "react";
import PhotoSubmission from "./photo-submission";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

type GameState = {
  phase: "waiting" | "not_ready" | "not_in_cycle" | "photos" | "voting" | "results_pending";
  week_number?: number;
  theme?: string;
  is_imposter?: boolean;
  starts_at?: string;
  voting_opens_at?: string;
  ends_at?: string;
  can_vote_imposter?: boolean;
  my_imposter_vote_target_id?: string | null;
  best_photo_unlocked?: boolean;
};

type PlayerOption = { user_id: string; username: string };
type Photo = {
  submission_id: string;
  username: string | null;
};
type RatingState = {
  phase: "not_open" | "locked" | "rating";
  eligible?: boolean;
  completed?: boolean;
  week_number?: number;
  deadline_at?: string;
  champion_submission_id?: string;
  challenger_submission_id?: string;
  final_photo_submission_id?: string | null;
  comparisons_done?: number;
  comparisons_total?: number;
};
type CycleResults = {
  available: boolean;
  week_number?: number;
  common_theme?: string;
  imposter_theme?: string;
  imposter_username?: string;
  players?: Array<{
    username: string | null;
    theme: string;
    is_imposter: boolean;
    cycle_points: number;
  }>;
  imposter_votes?: Array<{
    voter_username: string | null;
    chosen_username: string | null;
    correct: boolean;
  }>;
  photo_rankings?: Array<{
    username: string | null;
    votes_received: number;
    rank: number;
    points: number;
  }>;
};

type Props = {
  roomId: string;
  roomCode: string;
  roomStatus: "waiting" | "playing" | "finished";
};

function fmt(value?: string) {
  return value
    ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "";
}

export default function ImposterCycle({ roomId, roomCode, roomStatus }: Props) {
  const [game, setGame] = useState<GameState | null>(null);
  const [options, setOptions] = useState<PlayerOption[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [rating, setRating] = useState<RatingState | null>(null);
  const [results, setResults] = useState<CycleResults | null>(null);
  const [selectedImposter, setSelectedImposter] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (roomStatus !== "playing") return;

    const supabase = createBrowserSupabaseClient();
    const { data: stateData, error: stateError } = await supabase.rpc(
      "get_my_room_game_state",
      { p_code: roomCode }
    );

    if (stateError) {
      console.error("Loading impostor game state failed:", stateError.message);
      setError("Could not load the game. Please refresh the page.");
      return;
    }

    const next = stateData as GameState;
    const canRateBestPhoto = 
      next.best_photo_unlocked === true || next.is_imposter === true;
    setGame(next);
    setError("");

    if (next.my_imposter_vote_target_id) {
      setSelectedImposter(next.my_imposter_vote_target_id);
    }

    if (next.phase === "voting" && next.week_number !== undefined) {
      const [photoResponse, optionsResponse] = await Promise.all([
        supabase.rpc("get_room_cycle_photos", { p_code: roomCode }),
        supabase.rpc("get_room_cycle_voting_options", { p_code: roomCode }),
      ]);

      if (photoResponse.error) {
        console.error("Loading cycle photos failed:", photoResponse.error.message);
      } else {
        const photoData = photoResponse.data as { photos?: Photo[] };
        setPhotos(photoData?.photos ?? []);
      }

      if (optionsResponse.error) {
        console.error("Loading vote options failed:", optionsResponse.error.message);
      } else {
        const optionsData = optionsResponse.data as {
          is_imposter?: boolean;
          players?: PlayerOption[];
        };
        setOptions(optionsData?.players ?? []);
      }

      if (canRateBestPhoto) {
        const { data: ratingData, error: ratingError } = await supabase.rpc(
          "get_my_photo_rating",
          { p_code: roomCode }
        );
        if (ratingError) {
          console.error("Loading best-picture vote failed:", ratingError.message);
        } else {
          setRating(ratingData as RatingState);
        }
      } else {
        setRating(null);
      }
    } else {
      setPhotos([]);
      setOptions([]);
      setRating(null);
    }

    if (typeof next.week_number === "number" && next.week_number > 0) {
      const { data: resultData, error: resultError } = await supabase.rpc(
        "get_room_cycle_results",
        { p_code: roomCode, p_week_number: next.week_number - 1 }
      );
      if (resultError) {
        console.error("Loading previous cycle results failed:", resultError.message);
      } else {
        const previous = resultData as CycleResults;
        setResults(previous?.available ? previous : null);
      }
    }
  }, [roomCode, roomStatus]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (active) await load();
    };
    void run();
    const timer = window.setInterval(run, 10000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [load]);

  async function submitImposterVote() {
    if (!selectedImposter || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    const supabase = createBrowserSupabaseClient();
    const { error: voteError } = await supabase.rpc("submit_room_imposter_vote", {
      p_code: roomCode,
      p_guessed_imposter_id: selectedImposter,
    });
    setBusy(false);
    if (voteError) {
      console.error("Saving impostor vote failed:", voteError.message);
      setError("Could not save your vote. Check that voting is still open.");
      return;
    }
    setNotice("Vote saved. You can change it until the cycle ends.");
    await load();
  }

  async function ratePhoto(submissionId: string) {
    if (!game || game.week_number === undefined || busy) return;
    setBusy(true);
    setError("");
    const supabase = createBrowserSupabaseClient();
    const { error: rateError } = await supabase.rpc(
      "advance_room_photo_rating_by_submission",
      {
        p_code: roomCode,
        p_week_number: game.week_number,
        p_selected_submission_id: submissionId,
      }
    );
    setBusy(false);
    if (rateError) {
      console.error("Saving picture comparison failed:", rateError.message);
      setError("Could not save that picture choice. Check that voting is still open.");
      return;
    }
    await load();
  }

  async function restartPhotoVote() {
    if (!game || game.week_number === undefined || busy) return;
    setBusy(true);
    setError("");
    const supabase = createBrowserSupabaseClient();
    const { error: restartError } = await supabase.rpc("restart_room_photo_rating", {
      p_code: roomCode,
      p_week_number: game.week_number,
    });
    setBusy(false);
    if (restartError) {
      console.error("Restarting picture vote failed:", restartError.message);
      setError("Could not restart your picture vote. Check that voting is still open.");
      return;
    }
    await load();
  }

  if (roomStatus === "waiting") {
    return <p className="rounded bg-yellow-100 p-3 text-yellow-800">The game starts when the host is ready.</p>;
  }
  if (roomStatus !== "playing") return null;
  if (!game) return <p className="rounded border p-4">Loading this cycle…</p>;

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded border p-4">
        <h2 className="text-lg font-semibold">Cycle {((game.week_number ?? 0) + 1)}</h2>
        {game.theme && <p className="mt-2">Your theme: <strong>{game.theme}</strong></p>}
        {game.phase === "not_ready" && <p>The cycle is being prepared. Refresh shortly.</p>}
        {game.phase === "not_in_cycle" && <p>You are not assigned to this cycle.</p>}
        {game.phase === "photos" && game.week_number !== undefined && (
          <div className="mt-4 flex flex-col gap-2">
            <p>Submit or replace your photo before voting opens at {fmt(game.voting_opens_at)}.</p>
            <PhotoSubmission roomId={roomId} roomCode={roomCode} weekNumber={game.week_number} />
          </div>
        )}
        {game.phase === "voting" && <p className="mt-2">Voting closes at {fmt(game.ends_at)}. Results appear after the cycle ends.</p>}
      </section>

      {game.phase === "voting" && (
        <section className="flex flex-col gap-4 rounded border p-4">
          <h2 className="text-lg font-semibold">Vote for the imposter</h2>
          {game.is_imposter ? (
            <p>You don’t cast an impostor vote.</p>
          ) : (
            <>
              <p>Your vote is private. You can change it until the deadline.</p>
              <div className="flex flex-wrap gap-2">
                {options.map((player) => (
                  <button
                    key={player.user_id}
                    type="button"
                    onClick={() => setSelectedImposter(player.user_id)}
                    aria-pressed={selectedImposter === player.user_id}
                    className={selectedImposter === player.user_id
                      ? "rounded-full bg-indigo-600 px-4 py-2 text-white"
                      : "rounded-full border px-4 py-2"}
                  >
                    {player.username}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!selectedImposter || busy || !game.can_vote_imposter}
                onClick={submitImposterVote}
                className="self-start rounded bg-indigo-600 px-4 py-2 font-medium text-white disabled:opacity-50"
              >
                {busy ? "Saving…" : game.my_imposter_vote_target_id ? "Change impostor vote" : "Submit impostor vote"}
              </button>
              {game.best_photo_unlocked && <p>Your best-picture vote is unlocked below.</p>}
            </>
          )}

          {photos.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {photos.map((photo) => (
                <figure key={photo.submission_id} className="rounded border p-2">
                  <figcaption className="mb-2 text-center font-semibold">
                    {photo.username ?? "Unknown player"}
                  </figcaption>
                  <img
                    src={`/api/rooms/${roomCode}/photos/${photo.submission_id}`}
                    alt={`Photo by ${photo.username ?? "unknown player"}`}
                    className="max-h-80 w-full rounded object-contain"
                  />
                </figure>
              ))}
            </div>
          )}
        </section>
      )}

      {game.phase === "voting" &&
        (game.best_photo_unlocked === true || game.is_imposter === true) &&
        rating && (
        <section className="flex flex-col gap-4 rounded border p-4">
          <h2 className="text-lg font-semibold">Best-picture vote</h2>
          {!rating.eligible && <p>No other submitted photos were available for you to compare. No missed-vote penalty applies when you are ineligible.</p>}
          {rating.eligible && rating.completed && (
            <>
              {rating.final_photo_submission_id && (
                <figure>
                  <figcaption className="mb-2 font-semibold">
                    {photos.find(
                      (photo) =>
                        photo.submission_id === rating.final_photo_submission_id
                    )?.username ?? "Unknown player"}
                  </figcaption>
                  <img
                    src={`/api/rooms/${roomCode}/photos/${rating.final_photo_submission_id}`}
                    alt="Your current best-picture choice"
                    className="max-h-80 rounded border object-contain"
                  />
                </figure>
              )}
              <p>Your vote is saved. You can restart and change it until {fmt(rating.deadline_at)}.</p>
              <button type="button" onClick={restartPhotoVote} disabled={busy} className="self-start rounded border px-4 py-2 disabled:opacity-50">
                Change best-picture vote
              </button>
            </>
          )}
          {rating.eligible && !rating.completed && (
            <>
              <p>Choose the better picture. Your own picture is excluded. Compared {rating.comparisons_done ?? 0} of {rating.comparisons_total ?? 0}.</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  rating.champion_submission_id,
                  rating.challenger_submission_id,
                ].filter((id): id is string => Boolean(id)).map((id) => {
                  const photo = photos.find((item) => item.submission_id === id);
                  const username = photo?.username ?? "Unknown player";

                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={busy}
                      onClick={() => ratePhoto(id)}
                      className="rounded border p-2 disabled:opacity-50"
                    >
                      <span className="mb-2 block font-semibold">{username}</span>
                      <img
                        src={`/api/rooms/${roomCode}/photos/${id}`}
                        alt={`Photo by ${username}`}
                        className="max-h-72 w-full object-contain"
                      />
                      <span>Choose this picture</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {results && (
        <section className="flex flex-col gap-3 rounded border p-4">
          <h2 className="text-lg font-semibold">Cycle {((results.week_number ?? 0) + 1)} results</h2>
          <p>Common theme: <strong>{results.common_theme}</strong>. Imposter theme: <strong>{results.imposter_theme}</strong>.</p>
          <p>Imposter: <strong>{results.imposter_username}</strong>.</p>
          <h3 className="font-semibold">Imposter votes</h3>
          <ul className="list-disc pl-5">
            {(results.imposter_votes ?? []).map((vote, index) => (
              <li key={`${vote.voter_username}-${index}`}>
                {vote.voter_username} voted for {vote.chosen_username}: {vote.correct ? "correct" : "incorrect"}
              </li>
            ))}
          </ul>
          <h3 className="font-semibold">Best-picture rankings</h3>
          <ol className="list-decimal pl-5">
            {(results.photo_rankings ?? []).map((row, index) => (
              <li key={`${row.username}-${index}`}>
                {row.username}: {row.votes_received} votes, rank {row.rank}, {row.points} points
              </li>
            ))}
          </ol>
        </section>
      )}

      {error && <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
    </div>
  );
}