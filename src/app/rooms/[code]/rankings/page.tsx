import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

type RankingsPageProps = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ week?: string | string[] }>;
};

type ScoreRow = {
  username: string;
  points: number;
  rank: number;
  is_me: boolean;
};

type Leaderboard = {
  current_week: number;
  selected_week: number;
  available_weeks: number[];
  all_time: ScoreRow[];
  weekly: ScoreRow[];
};

export default function RankingsPage(props: RankingsPageProps) {
  return (
    <Suspense fallback={<p className="p-6">Loading rankings…</p>}>
      <RankingsContent {...props} />
    </Suspense>
  );
}

async function RankingsContent({ params, searchParams }: RankingsPageProps) {
  await connection();

  const { code: rawCode } = await params;
  const { week } = await searchParams;
  const code = rawCode.toUpperCase();

  const weekText = Array.isArray(week) ? week[0] : week;
  const requestedWeek = weekText && /^\d+$/.test(weekText) ? Number(weekText) : null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_room_leaderboard", {
    p_code: code,
    p_week_number: requestedWeek,
  });

  if (error) {
    const message = error.message.toLowerCase();

    if (message.includes("not a member") || message.includes("room not found")) {
      return (
        <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
          <h1 className="text-2xl font-bold">Rankings unavailable</h1>
          <p>You need to be a member of room {code} to see its rankings.</p>
          <Link href={`/rooms/${code}`} className="underline">Go to the room</Link>
        </main>
      );
    }

    if (message.includes("invalid week")) {
      return (
        <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
          <h1 className="text-2xl font-bold">That week doesn’t exist</h1>
          <Link href={`/rooms/${code}/rankings`} className="underline">
            Show the current week
          </Link>
        </main>
      );
    }

    console.error("Loading rankings failed:", { code, message: error.message });
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
        <h1 className="text-2xl font-bold">Could not load rankings</h1>
        <p>Please refresh the page. If it keeps failing, check the dev-server terminal.</p>
      </main>
    );
  }

  if (!data) {
    return <main className="p-6">Ranking data was not returned.</main>;
  }

  const leaderboard = data as unknown as Leaderboard;
  const weekNumbers = Array.from(
    new Set([...leaderboard.available_weeks, leaderboard.selected_week])
  ).sort((a, b) => b - a);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-gray-600">Picture Guessr</p>
        <h1 className="text-2xl font-bold">Rankings — room {code}</h1>
        <Link href={`/rooms/${code}`} className="text-sm underline">
          Back to the room
        </Link>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">All-time room total</h2>
        <ScoreTable rows={leaderboard.all_time} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">
          Week {leaderboard.selected_week + 1}
          {leaderboard.selected_week === leaderboard.current_week ? " (current)" : ""}
        </h2>

        <nav aria-label="Choose a week" className="flex flex-wrap gap-2">
          {weekNumbers.map((weekNumber) => (
            <Link
              key={weekNumber}
              href={`/rooms/${code}/rankings?week=${weekNumber}`}
              aria-current={weekNumber === leaderboard.selected_week ? "page" : undefined}
              className={
                weekNumber === leaderboard.selected_week
                  ? "rounded bg-indigo-600 px-3 py-1 text-sm text-white"
                  : "rounded border px-3 py-1 text-sm"
              }
            >
              Week {weekNumber + 1}
            </Link>
          ))}
        </nav>

        <ScoreTable rows={leaderboard.weekly} />
      </section>
    </main>
  );
}

function ScoreTable({ rows }: { rows: ScoreRow[] }) {
  if (rows.length === 0) {
    return <p className="text-gray-600">No players yet.</p>;
  }

  return (
    <ol className="flex flex-col gap-2">
      {rows.map((row, index) => (
        <li
          key={`${row.username}-${index}`}
          className={
            row.is_me
              ? "flex items-center gap-3 rounded border border-indigo-400 bg-indigo-50 p-3"
              : "flex items-center gap-3 rounded border p-3"
          }
        >
          <span className="w-8 text-center text-lg font-bold">{row.rank}</span>
          <span className="flex-1">
            {row.username}
            {row.is_me ? " (you)" : ""}
          </span>
          <span className="font-semibold">{row.points} pts</span>
        </li>
      ))}
    </ol>
  );
}