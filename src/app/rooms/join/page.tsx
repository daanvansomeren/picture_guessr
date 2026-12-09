import Link from "next/link";
import JoinRoomForm from "../join-room-form";

export default function JoinPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">Join a room</h1>
      <p className="text-sm text-gray-600">Enter the six-character code from your host.</p>
      <JoinRoomForm />
      <Link href="/" className="text-sm underline">Back to home</Link>
    </main>
  );
}
