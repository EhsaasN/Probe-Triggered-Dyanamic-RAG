import { createClient } from "@/lib/supabase/server";

export async function getChatSession() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error && error.name !== "AuthSessionMissingError") {
    return {
      response: Response.json(
        { error: "Could not verify your session. Please try again." },
        { status: 503 },
      ),
    } as const;
  }

  if (!data.user) {
    return {
      response: Response.json(
        { error: "Sign in to use chat." },
        { status: 401 },
      ),
    } as const;
  }

  return { supabase, user: data.user } as const;
}

export function logChatStorageError(
  operation: string,
  error: {
    code?: unknown;
    message?: unknown;
    name?: unknown;
    status?: unknown;
  },
) {
  console.error(`Chat storage ${operation} failed`, {
    status: typeof error.status === "number" ? error.status : undefined,
    code: typeof error.code === "string" ? error.code : undefined,
    name: typeof error.name === "string" ? error.name : undefined,
    message:
      typeof error.message === "string"
        ? error.message.slice(0, 200)
        : undefined,
  });
}
