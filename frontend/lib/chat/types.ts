export type GenerationSettings = {
  max_new_tokens: number;
  threshold: number;
  min_eval_tokens: number;
  patience: number;
};

export const DEFAULT_GENERATION_SETTINGS: GenerationSettings = {
  max_new_tokens: 40,
  threshold: 65,
  min_eval_tokens: 3,
  patience: 2,
};

export type GenerationResponse = {
  original_prompt: string;
  final_output: string;
  intercepted: boolean;
  retrieved_context: string | null;
};

export type GenerationMetadata = {
  original_prompt: string;
  intercepted: boolean;
  retrieved_context: string | null;
};

export type Conversation = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

export type ChatMessage = {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  reply_to_message_id: string | null;
  metadata: GenerationMetadata | null;
};
