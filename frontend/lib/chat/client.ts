import type {
  ChatMessage,
  Conversation,
  GenerationResponse,
  GenerationSettings,
} from "@/lib/chat/types";

export class ChatApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly userMessageId?: string,
  ) {
    super(message);
    this.name = "ChatApiError";
  }
}

async function request<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(input, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
      cache: "no-store",
    });
  } catch {
    throw new ChatApiError(
      "Could not reach the application server. Check your connection and retry.",
      0,
    );
  }

  let payload: Record<string, unknown> = {};
  try {
    const parsed: unknown = await response.json();
    if (typeof parsed === "object" && parsed !== null) {
      payload = parsed as Record<string, unknown>;
    }
  } catch {
    if (response.ok) {
      if (response.status === 204) {
        return undefined as T;
      }
      throw new ChatApiError("The application returned an invalid response.", 502);
    }
  }

  if (!response.ok) {
    throw new ChatApiError(
      typeof payload.error === "string"
        ? payload.error
        : "The request could not be completed. Please retry.",
      response.status,
      typeof payload.userMessageId === "string"
        ? payload.userMessageId
        : undefined,
    );
  }

  return payload as T;
}

export async function listConversations() {
  return request<{ conversations: Conversation[]; email: string | null }>(
    "/api/conversations",
  );
}

export async function createConversation() {
  const result = await request<{ conversation: Conversation }>(
    "/api/conversations",
    { method: "POST" },
  );
  return result.conversation;
}

export async function getConversation(conversationId: string) {
  return request<{ conversation: Conversation; messages: ChatMessage[] }>(
    `/api/conversations/${encodeURIComponent(conversationId)}`,
  );
}

export async function deleteConversation(conversationId: string) {
  await request<undefined>(
    `/api/conversations/${encodeURIComponent(conversationId)}`,
    { method: "DELETE" },
  );
}

export async function saveUserMessage(input: {
  conversationId: string;
  messageId: string;
  content: string;
}) {
  return request<{ message: ChatMessage }>(
    `/api/conversations/${encodeURIComponent(input.conversationId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify({
        messageId: input.messageId,
        content: input.content,
      }),
    },
  );
}

export async function generateAssistantResponse(input: {
  conversationId: string;
  messageId: string;
  settings: GenerationSettings;
}) {
  return request<GenerationResponse & { assistantMessage: ChatMessage }>(
    "/api/generate",
    {
      method: "POST",
      body: JSON.stringify(input),
    },
  );
}
