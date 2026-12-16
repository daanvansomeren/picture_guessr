"use client";

import { useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export default function RevokeSessionsPage() {
  const [message, setMessage] = useState("");

  async function revokeSessions() {
    const supabase = createBrowserSupabaseClient();
    const { error } = await supabase.auth.signOut({ scope: "global" });

    setMessage(
      error
        ? `Sign-out failed: ${error.message}`
        : "Signed out of all sessions. Please sign in again."
    );
  }

  return (
    <main className="p-6">
      <h1 className="mb-4 text-xl font-bold">Revoke sessions</h1>
      <button
        className="rounded border px-4 py-2"
        onClick={revokeSessions}
      >
        Sign out of all sessions
      </button>
      {message && <p className="mt-4">{message}</p>}
    </main>
  );
}