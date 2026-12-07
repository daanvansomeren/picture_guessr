import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">Log in</h1>

      {error && (
        <p className="rounded bg-red-100 p-2 text-sm text-red-700">
          Wrong username or password.
        </p>
      )}

      <form action={login} className="flex flex-col gap-3">
        <input
          name="username"
          required
          placeholder="Username"
          className="rounded border p-2"
        />
        <input
          name="password"
          type="password"
          required
          placeholder="Password"
          className="rounded border p-2"
        />
        <button type="submit" className="rounded bg-indigo-600 p-2 text-white">
          Log in
        </button>
      </form>
    </main>
  );
}