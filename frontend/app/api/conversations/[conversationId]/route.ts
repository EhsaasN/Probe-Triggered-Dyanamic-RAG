import {
  getChatSession,
  logChatStorageError,
} from "@/lib/chat/api-auth";

type RouteContext = {
  params: Promise<{ conversationId: string }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, context: RouteContext) {
  const session = await getChatSession();
  if ("response" in session) {
    return session.response;
  }

  const { conversationId } = await context.params;
  if (!uuidPattern.test(conversationId)) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }

  const { data: conversation, error: conversationError } = await session.supabase
    .from("conversations")
    .select("id, title, created_at, updated_at")
    .eq("id", conversationId)
    .eq("user_id", session.user.id)
    .maybeSingle();

  if (conversationError) {
    logChatStorageError("load conversation", conversationError);
    return Response.json(
      { error: "Could not load this conversation. Please retry." },
      { status: 503 },
    );
  }
  if (!conversation) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }

  const { data: messages, error: messagesError } = await session.supabase
    .from("messages")
    .select(
      "id, conversation_id, user_id, role, content, created_at, metadata, reply_to_message_id",
    )
    .eq("conversation_id", conversationId)
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: true })
    .limit(500);

  if (messagesError) {
    logChatStorageError("load messages", messagesError);
    return Response.json(
      { error: "Could not load this conversation. Please retry." },
      { status: 503 },
    );
  }

  return Response.json({ conversation, messages });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getChatSession();
  if ("response" in session) {
    return session.response;
  }

  const { conversationId } = await context.params;
  if (!uuidPattern.test(conversationId)) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }

  const { data, error } = await session.supabase
    .from("conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", session.user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    logChatStorageError("delete conversation", error);
    return Response.json(
      { error: "Could not delete this conversation. Please retry." },
      { status: 503 },
    );
  }
  if (!data) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }

  return new Response(null, { status: 204 });
}
