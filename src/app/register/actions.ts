"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isValidUsername, usernameToEmail } from "@/lib/username";

export async function register(
  _previousState: { error?: string },
  formData: FormData
): Promise<{ error?: string }> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!isValidUsername(username)) {
    return { error: "Use 3–20 characters: letters, numbers, or underscores." };
  }

  if (password.length < 8) {
    return { error: "Your password must be at least 8 characters." };
  }

  if (password !== confirmPassword) {
    return { error: "The passwords do not match." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: usernameToEmail(username),
    password,
    options: {
      data: { username },
    },
  });

  if (error) {
    console.error("Supabase sign-up failed:", {
      message: error.message,
      code: error.code,
      status: error.status,
    });
    return { error: "Could not create the account. That username may already be taken." };
  }

  if (!data.session) {
    return {
      error:
        "No session was created. For this prototype, turn off email confirmation in Supabase; the generated email address cannot receive confirmation emails.",
    };
  }

  redirect("/");
}
