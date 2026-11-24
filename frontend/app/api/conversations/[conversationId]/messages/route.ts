import {
  getChatSession,
  logChatStorageError,
} from "@/lib/chat/api-auth";

type RouteContext = {
  params: Promise<{ conversationId: string }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request, context: RouteContext) {
  const session = await getChatSession();
  if ("response" in session) {
    return session.response;
  }

  const { conversationId } = await context.params;
  if (!uuidPattern.test(conversationId)) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const requestBody = body as Record<string, unknown>;
  const messageId =
    typeof requestBody.messageId === "string" ? requestBody.messageId : "";
  const content =
    typeof requestBody.content === "string" ? requestBody.content.trim() : "";
  if (!uuidPattern.test(messageId) || !content || content.length > 10_000) {
    return Response.json(
      { error: "Enter a message of 1–10,000 characters." },
      { status: 400 },
    );
  }

  const { data: conversation, error: conversationError } =
    await session.supabase
      .from("conversations")
      .select("id, title")
      .eq("id", conversationId)
      .eq("user_id", session.user.id)
      .maybeSingle();

  if (conversationError) {
    logChatStorageError("verify message conversation", conversationError);
    return Response.json(
      { error: "Could not verify this conversation. Please retry." },
      { status: 503 },
    );
  }
  if (!conversation) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }

  const { data: existingMessage, error: existingMessageError } =
    await session.supabase
      .from("messages")
      .select(
        "id, conversation_id, user_id, role, content, created_at, metadata, reply_to_message_id",
      )
      .eq("id", messageId)
      .eq("conversation_id", conversationId)
      .eq("user_id", session.user.id)
      .eq("role", "user")
      .maybeSingle();

  if (existingMessageError) {
    logChatStorageError("check existing user message", existingMessageError);
    return Response.json(
      { error: "Could not verify this message. Please retry." },
      { status: 503 },
    );
  }
  if (existingMessage) {
    if (existingMessage.content !== content) {
      return Response.json(
        { error: "This message ID is already associated with different content." },
        { status: 409 },
      );
    }
    return Response.json({ message: existingMessage });
  }

  const { data: message, error: saveMessageError } = await session.supabase
    .from("messages")
    .insert({
      id: messageId,
      conversation_id: conversationId,
      user_id: session.user.id,
      role: "user",
      content,
    })
    .select(
      "id, conversation_id, user_id, role, content, created_at, metadata, reply_to_message_id",
    )
    .single();

  if (saveMessageError) {
    logChatStorageError("save user message", saveMessageError);
    return Response.json(
      { error: "Your message could not be saved. Check the database setup and retry." },
      { status: 503 },
    );
  }

  const title =
    conversation.title === "New chat"
      ? content.replace(/\s+/g, " ").slice(0, 60) || "New chat"
      : conversation.title;
  const { error: updateConversationError } = await session.supabase
    .from("conversations")
    .update({ title, updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", session.user.id);

  if (updateConversationError) {
    logChatStorageError("update conversation after message", updateConversationError);
  }

  return Response.json({ message }, { status: 201 });
}
