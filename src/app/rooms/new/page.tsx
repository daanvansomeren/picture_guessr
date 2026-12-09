import Link from "next/link";
import CreateRoomForm from "../create-room-form";

export default function NewRoomPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">Create a room</h1>
      <p className="text-sm text-gray-600">
        You’ll become the host. Once the lobby opens, share its code or invite link with friends.
      </p>
      <CreateRoomForm />
      <Link href="/" className="text-sm underline">Back to home</Link>
    </main>
  );
}
