import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import AssignmentForm from "../assignment-form";
import JoinRoomForm from "../join-room-form";
import RoomLobbyTools from "../room-lobby-tools";
import StartGameForm from "../start-game-form";
import GuessingPhase from "../guessing-phase";
import PhotoRating from "../photo-rating";

type RoomPageProps = {
  params: Promise<{ code: string }>;
};

type Assignment = {
  week_number: number;
  week_starts_at: string;
  provider_id: string | null;
  provider_username: string | null;
  prompt: string | null;
  submitted_at: string | null;
  is_my_turn: boolean;
};

type PendingAssignment = {
  week_number: number;
  week_starts_at: string;
};

type RoomDetails = {
  id: string;
  code: string;
  status: "waiting" | "playing" | "finished";
  is_host: boolean;
  created_at: string;
  players: Array<{ username: string; is_host: boolean }>;
  weekly_assignment: Assignment | null;
  my_pending_assignments: PendingAssignment[];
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
          <Link href="/rooms/join" className="text-sm underline">Enter a different room code</Link>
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
  const assignment = room.weekly_assignment;
  const pendingAssignments = room.my_pending_assignments ?? [];
  const olderPendingAssignments = pendingAssignments.filter(
    (pending) => pending.week_number !== assignment?.week_number
  );

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col gap-5 p-6">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-gray-600">Picture Guessr lobby</p>
        <h1 className="text-2xl font-bold">Room {room.code}</h1>
        <p>Status: <strong>{STATUS_LABELS[room.status]}</strong></p>
        {room.is_host && <p className="text-sm">You are the host.</p>}
      </header>

      <RoomLobbyTools code={room.code} />

      <Link
        href={`/rooms/${room.code}/rankings`}
        className="self-start rounded border px-4 py-2 font-medium"
      >
        View rankings
      </Link>

      {room.status === "waiting" && room.is_host && (
        <StartGameForm roomCode={room.code} playerCount={room.players.length} />
      )}
      {room.status === "waiting" && !room.is_host && (
        <p className="rounded bg-yellow-100 p-3 text-yellow-800">
          Waiting for the host to start the game…
        </p>
      )}
      {room.status === "playing" && (
        <p className="rounded bg-green-100 p-3 text-green-800">The game is running.</p>
      )}
      {room.status === "finished" && (
        <p className="rounded bg-gray-200 p-3 text-gray-700">This game has finished.</p>
      )}

      <section className="flex flex-col gap-3 rounded border p-4">
        <h2 className="text-lg font-semibold">Assignment of the week</h2>

        {!assignment && (
          <p className="text-gray-600">There is no weekly assignment for this room yet.</p>
        )}

        {assignment && (
          <>
            <p className="text-sm text-gray-600">Week {assignment.week_number + 1}</p>

            {assignment.provider_id === null ? (
              <p className="rounded bg-yellow-100 p-3 text-yellow-800">
                No one is available for a new assignment yet. A player with an outstanding prompt needs to submit it first.
              </p>
            ) : (
              <p>
                Prompt provider: <strong>{assignment.provider_username ?? "Player"}</strong>
              </p>
            )}

            {assignment.prompt ? (
              <p className="rounded bg-indigo-50 p-4 text-lg">{assignment.prompt}</p>
            ) : assignment.is_my_turn ? (
              <>
                <p>You were picked. Please provide this week’s text prompt.</p>
                <AssignmentForm roomCode={room.code} weekNumber={assignment.week_number} />
              </>
            ) : assignment.provider_id !== null ? (
              <p className="text-gray-600">Waiting for the selected player to provide the prompt.</p>
            ) : null}
          </>
        )}

        <GuessingPhase
          roomId={room.id}
          roomCode={room.code}
          roomStatus={room.status}
          assignmentPrompt={assignment?.prompt ?? null}
        />

        <PhotoRating roomCode={room.code} />

        {assignment?.prompt && room.status !== "playing" && (
          <p className="text-sm text-gray-600">
            Start the game before submitting a photo.
          </p>
        )}
      </section>

      {olderPendingAssignments.map((pending) => (
        <section key={pending.week_number} className="flex flex-col gap-2 rounded border p-4">
          <h2 className="font-semibold">Your unsubmitted assignment — week {pending.week_number + 1}</h2>
          <p className="text-sm text-gray-600">
            You were selected for this earlier week. Submit it before you can be selected again.
          </p>
          <AssignmentForm roomCode={room.code} weekNumber={pending.week_number} />
        </section>
      ))}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Players ({room.players.length})</h2>
        <ul className="flex flex-col gap-2">
          {room.players.map((player, index) => (
            <li key={`${player.username}-${index}`} className="rounded border p-3">
              {player.username}{player.is_host ? " — host" : ""}
            </li>
          ))}
        </ul>
      </section>

      <Link href="/" className="text-sm underline">Back to your rooms</Link>
    </main>
  );
}