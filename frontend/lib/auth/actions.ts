"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAppUrl } from "@/lib/supabase/config";
import { supabaseAuthFetch } from "@/lib/supabase/fetch";

export type AuthActionState = {
  error?: string;
  success?: string;
};

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." } as const;
  }

  if (password.length < 8) {
    return {
      error: "Password must be at least 8 characters long.",
    } as const;
  }

  return { email, password } as const;
}

function getAuthErrorMessage(error: {
  code?: string;
  message: string;
  name?: string;
  status?: number;
}) {
  if (error.name === "AuthRetryableFetchError" || error.status === 0) {
    return "Could not reach Supabase within 10 seconds. Check your connection and try again.";
  }

  switch (error.code) {
    case "invalid_credentials":
      return "The email or password is incorrect.";
    case "email_not_confirmed":
      return "Confirm your email using the link we sent before signing in.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Try signing in instead.";
    case "weak_password":
      return "Choose a stronger password with at least 8 characters.";
    default:
      return "We could not complete that request. Please try again.";
  }
}

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const credentials = readCredentials(formData);
  if ("error" in credentials) {
    return credentials;
  }

  const supabase = await createClient(supabaseAuthFetch);
  const { error } = await supabase.auth.signInWithPassword(credentials);

  if (error) {
    return { error: getAuthErrorMessage(error) };
  }

  redirect("/chat");
}

export async function signupAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const credentials = readCredentials(formData);
  if ("error" in credentials) {
    return credentials;
  }

  const passwordConfirmation = String(
    formData.get("passwordConfirmation") ?? "",
  );
  if (credentials.password !== passwordConfirmation) {
    return { error: "The passwords do not match." };
  }

  const supabase = await createClient(supabaseAuthFetch);
  const { data, error } = await supabase.auth.signUp({
    ...credentials,
    options: {
      emailRedirectTo: `${getAppUrl()}/auth/callback`,
    },
  });

  if (error) {
    console.error("Supabase signup failed", {
      status: error.status,
      code: error.code,
      name: error.name,
    });
    return { error: getAuthErrorMessage(error) };
  }

  if (data.session) {
    redirect("/chat");
  }

  return {
    success:
      "Your account was created. Check your email and confirm your address before signing in.",
  };
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error) {
    console.error("Supabase remote sign-out failed after local sign-out", {
      status: error.status,
      code: error.code,
      name: error.name,
    });
  }

  redirect("/login");
}
