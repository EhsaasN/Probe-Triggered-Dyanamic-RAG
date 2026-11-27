import type { Conversation } from "@/lib/chat/types";

export function getInitialConversationId(
  conversations: readonly Conversation[],
  requestedId: string | null,
): string | null {
  if (requestedId && conversations.some((item) => item.id === requestedId)) {
    return requestedId;
  }

  return conversations[0]?.id ?? null;
}
