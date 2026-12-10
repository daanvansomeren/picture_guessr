"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type RoomActionState = { error?: string };

type RoomRpcRow = { room_id: string; code: string };

export async function createRoom(
  _previousState: RoomActionState,
  _formData: FormData
): Promise<RoomActionState> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_room");

  if (error) {
    console.error("Room creation failed:", {
      message: error.message,
      code: error.code,
    });
    return { error: "Could not create a room. Please try again." };
  }

  // A SQL function declared RETURNS TABLE is returned as an array of rows.
  const rows = data as unknown as RoomRpcRow[] | null;
  const room = rows?.[0];

  if (!room?.code) {
    console.error("create_room returned no room code");
    return { error: "The room was created, but its code was not returned." };
  }

  redirect(`/rooms/${room.code}`);
}

export async function joinRoom(
  _previousState: RoomActionState,
  formData: FormData
): Promise<RoomActionState> {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();

  // The database generates six hexadecimal characters (0–9 and A–F).
  if (!/^[0-9A-F]{6}$/.test(code)) {
    return { error: "Enter a valid six-character room code." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("join_room", { p_code: code });

  if (error) {
    console.error("Joining room failed:", {
      message: error.message,
      code: error.code,
    });
    return { error: "Could not join that room. Check the code and try again." };
  }

  redirect(`/rooms/${code}`);
}

export async function startRoom(
  _previousState: RoomActionState,
  formData: FormData
): Promise<RoomActionState> {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();

  if (!/^[0-9A-F]{6}$/.test(code)) {
    return { error: "Invalid room code." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("start_room", { p_code: code });

  if (error) {
    const message = error.message.toLowerCase();

    console.error("Starting room failed:", {
      message: error.message,
      code: error.code,
    });

    if (message.includes("only the host")) {
      return { error: "Only the host can start the game." };
    }

    if (message.includes("already started")) {
      return { error: "This game has already started." };
    }

    return { error: "Could not start the game. Please try again." };
  }

  redirect(`/rooms/${code}`);
}
