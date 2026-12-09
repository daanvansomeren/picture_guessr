import Link from "next/link";
import RegisterForm from "./register-form";

export default function RegisterPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-bold">Create account</h1>
      <RegisterForm />
      <p className="text-sm">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </main>
  );
}
