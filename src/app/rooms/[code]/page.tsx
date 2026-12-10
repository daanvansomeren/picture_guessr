import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import JoinRoomForm from "../join-room-form";
import RoomLobbyTools from "../room-lobby-tools";
import StartGameForm from "../start-game-form";

type RoomPageProps = {
  params: Promise<{ code: string }>;
};

type RoomDetails = {
  id: string;
  code: string;
  status: "waiting" | "playing" | "finished";
  is_host: boolean;
  created_at: string;
  players: Array<{ username: string; is_host: boolean }>;
};

const STATUS_LABELS: Record<RoomDetails["status"], string> = {
  waiting: "Waiting",
  playing: "Running",
  finished: "Finished",
};

export default function RoomPage({ params }: RoomPageProps) {
  return (
    <Suspense fallback={<p className="p-6">Loading room…</p>}>
      <RoomContent params={params} />
    </Suspense>
  );
}

async function RoomContent({ params }: RoomPageProps) {
  await connection();

  const { code: rawCode } = await params;
  const code = rawCode.toUpperCase();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_room", { p_code: code });

  if (error) {
    const message = error.message.toLowerCase();

    if (message.includes("not a member")) {
      return (
        <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
          <h1 className="text-2xl font-bold">Room {code}</h1>
          <p>This room is open. Join to see the lobby.</p>
          <JoinRoomForm roomCode={code} />
          <Link href="/rooms/join" className="text-sm underline">
            Enter a different room code
          </Link>
        </main>
      );
    }

    if (message.includes("room not found")) {
      return (
        <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
          <h1 className="text-2xl font-bold">Room not found</h1>
          <p>Check the invite link or ask the host for a new code.</p>
          <Link href="/rooms/join" className="underline">Enter a room code</Link>
        </main>
      );
    }

    console.error("Loading room failed:", { code, message: error.message });
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
        <h1 className="text-2xl font-bold">Could not load room</h1>
        <p>Please refresh the page. If it keeps failing, check the dev-server terminal.</p>
      </main>
    );
  }

  if (!data) {
    return <main className="p-6">Room data was not returned.</main>;
  }

  const room = data as unknown as RoomDetails;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-5 p-6">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-gray-600">Picture Guessr lobby</p>
        <h1 className="text-2xl font-bold">Room {room.code}</h1>
        <p>Status: <strong>{STATUS_LABELS[room.status]}</strong></p>
        {room.is_host && <p className="text-sm">You are the host.</p>}
      </header>

      <RoomLobbyTools code={room.code} />

      {room.status === "waiting" && room.is_host && (
        <StartGameForm roomCode={room.code} playerCount={room.players.length} />
      )}

      {room.status === "waiting" && !room.is_host && (
        <p className="rounded bg-yellow-100 p-3 text-yellow-800">
          Waiting for the host to start the game…
        </p>
      )}

      {room.status === "playing" && (
        <p className="rounded bg-green-100 p-3 text-green-800">
          The game is running! The picture rounds will be added next.
        </p>
      )}

      {room.status === "finished" && (
        <p className="rounded bg-gray-200 p-3 text-gray-700">
          This game has finished.
        </p>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Players ({room.players.length})</h2>
        <ul className="flex flex-col gap-2">
          {room.players.map((player, index) => (
            <li
              key={`${player.username}-${index}`}
              className="rounded border p-3"
            >
              {player.username}{player.is_host ? " — host" : ""}
            </li>
          ))}
        </ul>
      </section>

      <Link href="/" className="text-sm underline">Back to your rooms</Link>
    </main>
  );
}
