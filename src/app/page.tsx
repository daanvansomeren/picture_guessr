import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

type RoomStatus = "waiting" | "playing" | "finished";

type MyRoom = {
  code: string;
  status: RoomStatus;
  is_host: boolean;
  player_count: number;
  created_at: string;
};

const STATUS_LABELS: Record<RoomStatus, string> = {
  waiting: "Waiting",
  playing: "Running",
  finished: "Finished",
};

const STATUS_STYLES: Record<RoomStatus, string> = {
  waiting: "bg-yellow-100 text-yellow-800",
  playing: "bg-green-100 text-green-800",
  finished: "bg-gray-200 text-gray-700",
};

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold">Picture Guessr</h1>
        <div className="flex gap-3">
          <Link
            href="/rooms/new"
            className="rounded bg-indigo-600 px-4 py-2 font-medium text-white"
          >
            Create a room
          </Link>
          <Link href="/rooms/join" className="rounded border px-4 py-2">
            Join a room
          </Link>
        </div>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Your rooms</h2>
        <Suspense fallback={<p>Loading your rooms…</p>}>
          <MyRooms />
        </Suspense>
      </section>
    </main>
  );
}

async function MyRooms() {
  await connection();

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_rooms");

  if (error) {
    console.error("Loading rooms failed:", {
      message: error.message,
      code: error.code,
    });
    return (
      <p role="alert" className="rounded bg-red-100 p-2 text-sm text-red-700">
        Could not load your rooms. Please refresh the page.
      </p>
    );
  }

  const rooms = (data ?? []) as unknown as MyRoom[];

  if (rooms.length === 0) {
    return (
      <p className="text-gray-600">
        You are not in any rooms yet. Create one or join with a code.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {rooms.map((room) => (
        <li key={room.code}>
          <Link
            href={`/rooms/${room.code}`}
            className="flex items-center justify-between gap-3 rounded border p-4 hover:bg-gray-50"
          >
            <div className="flex flex-col gap-1">
              <span className="font-mono text-lg font-semibold">
                {room.code}
              </span>
              <span className="text-sm text-gray-600">
                {room.player_count === 1
                  ? "1 player"
                  : `${room.player_count} players`}
              </span>
            </div>

            <div className="flex flex-col items-end gap-1">
              <span
                className={`rounded px-2 py-1 text-xs font-medium ${STATUS_STYLES[room.status]}`}
              >
                {STATUS_LABELS[room.status]}
              </span>
              <span className="text-xs text-gray-600">
                {room.is_host ? "You are the host" : "Player"}
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
