"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type RoomLobbyToolsProps = {
  code: string;
};

export default function RoomLobbyTools({ code }: RoomLobbyToolsProps) {
  const router = useRouter();
  const [inviteUrl, setInviteUrl] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setInviteUrl(`${window.location.origin}/rooms/${code}`);

    // Refresh the server-rendered roster periodically while we build the lobby.
    const timer = window.setInterval(() => router.refresh(), 5000);
    return () => window.clearInterval(timer);
  }, [code, router]);

  async function copyInviteLink() {
    if (!inviteUrl || !navigator.clipboard) {
      setMessage("Copy is unavailable. You can copy the link from the box.");
      return;
    }

    try {
      await navigator.clipboard.writeText(inviteUrl);
      setMessage("Invite link copied!");
    } catch {
      setMessage("Could not copy automatically. Copy the link from the box.");
    }
  }

  return (
    <section className="flex flex-col gap-2 rounded border p-4">
      <label htmlFor="invite-link" className="font-medium">Invite link</label>
      <input
        id="invite-link"
        readOnly
        value={inviteUrl}
        placeholder="Preparing invite link…"
        className="rounded border p-2 text-sm"
      />
      <button
        type="button"
        onClick={copyInviteLink}
        disabled={!inviteUrl}
        className="self-start rounded border px-3 py-2 disabled:opacity-50"
      >
        Copy invite link
      </button>
      {message && <p role="status" className="text-sm">{message}</p>}
      <p className="text-sm text-gray-600">
        The player list refreshes automatically every five seconds.
      </p>
    </section>
  );
}
