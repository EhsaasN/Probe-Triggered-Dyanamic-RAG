import {
  getChatSession,
  logChatStorageError,
} from "@/lib/chat/api-auth";

export async function GET() {
  const session = await getChatSession();
  if ("response" in session) {
    return session.response;
  }

  const { data, error } = await session.supabase
    .from("conversations")
    .select("id, title, created_at, updated_at")
    .eq("user_id", session.user.id)
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) {
    logChatStorageError("list conversations", error);
    return Response.json(
      { error: "Chat history is unavailable. Check the database setup and retry." },
      { status: 503 },
    );
  }

  return Response.json({
    conversations: data,
    email: session.user.email ?? null,
  });
}

export async function POST() {
  const session = await getChatSession();
  if ("response" in session) {
    return session.response;
  }

  const { data, error } = await session.supabase
    .from("conversations")
    .insert({ user_id: session.user.id })
    .select("id, title, created_at, updated_at")
    .single();

  if (error) {
    logChatStorageError("create conversation", error);
    return Response.json(
      { error: "Could not create a conversation. Check the database setup and retry." },
      { status: 503 },
    );
  }

  return Response.json({ conversation: data }, { status: 201 });
}
