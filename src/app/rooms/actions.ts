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
    console.error("Room creation failed:", { message: error.message, code: error.code });
    return { error: "Could not create a room. Please try again." };
  }

  const rows = data as unknown as RoomRpcRow[] | null;
  const room = rows?.[0];
  if (!room?.code) {
    return { error: "The room was created, but its code was not returned." };
  }

  redirect(`/rooms/${room.code}`);
}

export async function joinRoom(
  _previousState: RoomActionState,
  formData: FormData
): Promise<RoomActionState> {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();

  if (!/^[0-9A-F]{6}$/.test(code)) {
    return { error: "Enter a valid six-character room code." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("join_room", { p_code: code });

  if (error) {
    console.error("Joining room failed:", { message: error.message, code: error.code });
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
    console.error("Starting room failed:", { message: error.message, code: error.code });
    if (error.message.toLowerCase().includes("only the host")) {
      return { error: "Only the host can start the game." };
    }
    return { error: "Could not start the game. Please try again." };
  }

  redirect(`/rooms/${code}`);
}

export async function submitWeeklyAssignment(
  _previousState: RoomActionState,
  formData: FormData
): Promise<RoomActionState> {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  const weekRaw = String(formData.get("weekNumber") ?? "");
  const weekNumber = Number(weekRaw);
  const prompt = String(formData.get("prompt") ?? "").trim();

  if (!/^[0-9A-F]{6}$/.test(code)) {
    return { error: "Invalid room code." };
  }
  if (weekRaw === "" || !Number.isSafeInteger(weekNumber) || weekNumber < 0) {
    return { error: "Invalid assignment week." };
  }
  if (prompt.length < 1 || prompt.length > 300) {
    return { error: "Enter a prompt between 1 and 300 characters." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_weekly_assignment", {
    p_code: code,
    p_week_number: weekNumber,
    p_prompt: prompt,
  });

  if (error) {
    console.error("Submitting weekly assignment failed:", {
      message: error.message,
      code: error.code,
    });
    const message = error.message.toLowerCase();
    if (message.includes("not the selected provider")) {
      return { error: "Only the selected person can submit this assignment." };
    }
    if (message.includes("already been submitted")) {
      return { error: "This assignment has already been submitted." };
    }
    return { error: "Could not submit the assignment. Please try again." };
  }

  redirect(`/rooms/${code}`);
}
