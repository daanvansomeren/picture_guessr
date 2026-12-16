import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const BUCKET = "room-submissions";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif",
]);

function proxyNotFound(reason: string) { if (process.env.NODE_ENV === "development") { console.warn(`[photo-proxy] ${reason}`); return new NextResponse(`Not found: ${reason}`, { status: 404 }); } return new NextResponse("Not found", { status: 404 }); } 

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string; submissionId: string }> }
) {
  const { code: rawCode, submissionId } = await context.params;
  const code = rawCode.trim().toUpperCase();
  if (!/^[0-9A-F]{6}$/.test(code) || !UUID_RE.test(submissionId)) {
    return new NextResponse("Not found", proxyNotFound("invalid-code-or-id"));
  }

  const userClient = await createClient();
  const { data: authData, error: authError } = await userClient.auth.getUser();
  if (authError || !authData.user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const admin = createAdminClient();
  const { data: room } = await admin
    .from("rooms")
    .select("id, status")
    .eq("code", code)
    .maybeSingle();
  if (!room) return new NextResponse("Not found", proxyNotFound("room-not-found"));

  const { data: member } = await admin
    .from("room_members")
    .select("user_id")
    .eq("room_id", room.id)
    .eq("user_id", authData.user.id)
    .maybeSingle();
  if (!member) return new NextResponse("Not found", proxyNotFound("not-a-member"));

  const { data: photo } = await admin
    .from("room_photo_submissions")
    .select("id, room_id, week_number, object_path, mime_type")
    .eq("id", submissionId)
    .eq("room_id", room.id)
    .maybeSingle();
  if (!photo || !ALLOWED_TYPES.has(photo.mime_type)) {
    return new NextResponse("Not found", proxyNotFound("photo-row-or-mime"));
  }

  const { data: cycle } = await admin
    .from("room_game_cycles")
    .select("voting_opens_at, ends_at, scores_finalized")
    .eq("room_id", room.id)
    .eq("week_number", photo.week_number)
    .maybeSingle();
  if (!cycle) return new NextResponse("Not found", proxyNotFound("cycle-row-missing"));

  const now = Date.now();
  const canViewDuringVote =
    room.status === "playing" &&
    now >= new Date(cycle.voting_opens_at).getTime() &&
    now < new Date(cycle.ends_at).getTime();
  const canViewAfterReveal = cycle.scores_finalized === true;
  if (!canViewDuringVote && !canViewAfterReveal) {
    return new NextResponse("Not found", proxyNotFound("outside-vote-and-reveal-window"));
  }

  const { data: image, error: downloadError } = await admin.storage
    .from(BUCKET)
    .download(photo.object_path);
  if (downloadError || !image) {
    return new NextResponse("Not found", proxyNotFound("storage-object-missing"));
  }

  return new NextResponse(image, {
    headers: {
      "Content-Type": photo.mime_type,
      "Content-Length": String(image.size),
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    },
  });
}