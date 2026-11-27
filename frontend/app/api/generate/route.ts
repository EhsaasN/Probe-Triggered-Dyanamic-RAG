import {
  getChatSession,
  logChatStorageError,
} from "@/lib/chat/api-auth";
import {
  GenerationServiceError,
  generateAnswer,
} from "@/lib/chat/generation-service";
import type {
  ChatMessage,
  GenerationResponse,
  GenerationSettings,
} from "@/lib/chat/types";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const maxDuration = 150;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isSettings(value: unknown): value is GenerationSettings {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const settings = value as Record<string, unknown>;
  return (
    Number.isInteger(settings.max_new_tokens) &&
    Number(settings.max_new_tokens) >= 1 &&
    Number(settings.max_new_tokens) <= 512 &&
    typeof settings.threshold === "number" &&
    Number.isFinite(settings.threshold) &&
    settings.threshold >= 0 &&
    settings.threshold <= 100 &&
    Number.isInteger(settings.min_eval_tokens) &&
    Number(settings.min_eval_tokens) >= 1 &&
    Number(settings.min_eval_tokens) <= 128 &&
    Number.isInteger(settings.patience) &&
    Number(settings.patience) >= 1 &&
    Number(settings.patience) <= 32
  );
}

function getStoredGeneration(
  prompt: string,
  assistantMessage: ChatMessage,
): GenerationResponse {
  const metadata =
    typeof assistantMessage.metadata === "object" &&
    assistantMessage.metadata !== null
      ? (assistantMessage.metadata as Record<string, unknown>)
      : {};

  return {
    original_prompt:
      typeof metadata.original_prompt === "string"
        ? metadata.original_prompt
        : prompt,
    final_output: assistantMessage.content,
    intercepted: metadata.intercepted === true,
    retrieved_context:
      typeof metadata.retrieved_context === "string"
        ? metadata.retrieved_context
        : null,
  };
}

export async function POST(request: Request) {
  const session = await getChatSession();
  if ("response" in session) {
    return session.response;
  }

  const rateLimit = checkRateLimit(`generation:${session.user.id}`, 20, 200);
  if (!rateLimit.allowed) {
    return Response.json(
      { error: "Too many generation requests. Please retry shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      },
    );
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
  const conversationId =
    typeof requestBody.conversationId === "string"
      ? requestBody.conversationId
      : "";
  const messageId =
    typeof requestBody.messageId === "string" ? requestBody.messageId : "";

  if (
    !uuidPattern.test(conversationId) ||
    !uuidPattern.test(messageId) ||
    !isSettings(requestBody.settings)
  ) {
    return Response.json(
      { error: "Check your conversation and generation settings, then retry." },
      { status: 400 },
    );
  }

  const { data: conversation, error: conversationError } =
    await session.supabase
      .from("conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("user_id", session.user.id)
      .maybeSingle();

  if (conversationError) {
    logChatStorageError("verify generation conversation", conversationError);
    return Response.json(
      { error: "Could not verify this conversation. Please retry." },
      { status: 503 },
    );
  }
  if (!conversation) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }

  const { data: userMessage, error: userMessageError } = await session.supabase
    .from("messages")
    .select(
      "id, conversation_id, user_id, role, content, created_at, metadata, reply_to_message_id",
    )
    .eq("id", messageId)
    .eq("conversation_id", conversationId)
    .eq("user_id", session.user.id)
    .eq("role", "user")
    .maybeSingle();

  if (userMessageError) {
    logChatStorageError("load generation prompt", userMessageError);
    return Response.json(
      { error: "Could not load your saved message. Please retry." },
      { status: 503 },
    );
  }
  if (!userMessage) {
    return Response.json(
      { error: "Save your message before requesting a response." },
      { status: 404 },
    );
  }

  const { data: existingAssistant, error: existingAssistantError } =
    await session.supabase
      .from("messages")
      .select(
        "id, conversation_id, user_id, role, content, created_at, metadata, reply_to_message_id",
      )
      .eq("reply_to_message_id", userMessage.id)
      .eq("conversation_id", conversationId)
      .eq("user_id", session.user.id)
      .eq("role", "assistant")
      .maybeSingle();

  if (existingAssistantError) {
    logChatStorageError("load existing assistant response", existingAssistantError);
    return Response.json(
      { error: "Could not check the previous response. Please retry." },
      { status: 503 },
    );
  }
  if (existingAssistant) {
    return Response.json({
      ...getStoredGeneration(userMessage.content, existingAssistant),
      assistantMessage: existingAssistant,
    });
  }

  let generated: GenerationResponse;
  try {
    generated = await generateAnswer(userMessage.content, requestBody.settings);
  } catch (error) {
    const message =
      error instanceof GenerationServiceError
        ? error.message
        : "The model service could not complete this request. Your message is saved; you can retry it.";
    const status =
      error instanceof GenerationServiceError && error.kind === "timeout"
        ? 504
        : 502;
    return Response.json({ error: message }, { status });
  }

  const { data: assistantMessage, error: saveAssistantError } =
    await session.supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        user_id: session.user.id,
        role: "assistant",
        reply_to_message_id: userMessage.id,
        content: generated.final_output,
        metadata: {
          original_prompt: generated.original_prompt,
          intercepted: generated.intercepted,
          retrieved_context: generated.retrieved_context,
        },
      })
      .select(
        "id, conversation_id, user_id, role, content, created_at, metadata, reply_to_message_id",
      )
      .single();

  if (saveAssistantError) {
    logChatStorageError("save assistant response", saveAssistantError);
    return Response.json(
      {
        error: "The answer was generated but could not be saved. Retry generation.",
      },
      { status: 503 },
    );
  }

  const { error: updateTimestampError } = await session.supabase
    .from("conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", session.user.id);

  if (updateTimestampError) {
    logChatStorageError("update conversation activity", updateTimestampError);
  }

  return Response.json({ ...generated, assistantMessage });
}
