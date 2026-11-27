"use client";

import type { ChatMessage } from "@/lib/chat/types";
import { cleanAssistantOutput } from "@/lib/chat/response-format";
import { Icon } from "@/components/chat/Icon";

type Props = {
  message: ChatMessage;
  isGenerating: boolean;
  failure?: { message: string; persisted: boolean };
  onRetry: (message: ChatMessage) => void;
};

export function ChatMessageView({
  message,
  isGenerating,
  failure,
  onRetry,
}: Props) {
  const metadata =
    message.role === "assistant" ? message.metadata : null;
  const timestamp = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(message.created_at));
  const hasRetrievedContext =
    typeof metadata?.retrieved_context === "string" &&
    metadata.retrieved_context.trim().length > 0;
  const status = hasRetrievedContext
    ? "Retrieval-based regeneration"
    : metadata?.intercepted
      ? "Interception without retrieved context"
      : "Normal generation";
  const content =
    message.role === "assistant" && metadata
      ? cleanAssistantOutput(message.content, metadata.original_prompt)
      : message.content;

  return (
    <article
      className={`flex gap-3 sm:gap-4 ${
        message.role === "user" ? "flex-row-reverse" : ""
      }`}
    >
      <span
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
          message.role === "assistant"
            ? "border border-cyan-300/15 bg-cyan-300/10 text-cyan-100"
            : "bg-white/[0.08] text-slate-300"
        }`}
      >
        <Icon
          name={message.role === "assistant" ? "sparkles" : "user"}
          className="h-4 w-4"
        />
      </span>
      <div
        className={`min-w-0 max-w-[85%] sm:max-w-[78%] ${
          message.role === "user" ? "text-right" : ""
        }`}
      >
        <div
          className={`mb-1.5 flex items-center gap-2 text-[11px] ${
            message.role === "user" ? "justify-end" : ""
          }`}
        >
          <span className="font-medium text-slate-400">
            {message.role === "assistant" ? "Probe RAG" : "You"}
          </span>
          <time className="text-slate-600" dateTime={message.created_at}>
            {timestamp} UTC
          </time>
        </div>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-7 ${
            message.role === "user"
              ? "rounded-tr-md bg-cyan-300/[0.12] text-slate-100"
              : "rounded-tl-md border border-white/[0.07] bg-white/[0.035] text-slate-200"
          }`}
        >
          <p className="whitespace-pre-wrap break-words">{content}</p>
        </div>

        {failure && (
          <div
            className={`mt-2 rounded-xl border border-rose-300/15 bg-rose-300/[0.06] p-3 text-left ${
              message.role === "user" ? "ml-auto" : ""
            }`}
          >
            <p className="text-xs leading-5 text-rose-100">{failure.message}</p>
            <p className="mt-1 text-[11px] text-slate-400">
              {failure.persisted
                ? "This message is saved; retrying will not create a duplicate."
                : "This message stays in the composer until it is saved."}
            </p>
            <button
              className="mt-2 text-xs font-semibold text-cyan-200 hover:text-cyan-100 disabled:opacity-50"
              disabled={isGenerating}
              onClick={() => onRetry(message)}
              type="button"
            >
              Retry
            </button>
          </div>
        )}

        {metadata && (
          <div className="mt-3 text-left">
            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${
                  metadata.intercepted
                    ? "border-amber-300/20 bg-amber-300/[0.07] text-amber-100"
                    : "border-white/10 bg-white/[0.03] text-slate-400"
                }`}
              >
                {metadata.intercepted
                  ? "Hallucination interception"
                  : "No interception"}
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] font-medium text-slate-400">
                {hasRetrievedContext ? "Dynamic retrieval used" : "No retrieval"}
              </span>
              <span className="rounded-full border border-cyan-300/15 bg-cyan-300/[0.05] px-2.5 py-1 text-[10px] font-medium text-cyan-100">
                {status}
              </span>
            </div>
            {hasRetrievedContext && (
              <details className="mt-3 overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.025]">
                <summary className="cursor-pointer px-3 py-2.5 text-xs font-medium text-slate-300 hover:text-white">
                  View retrieved context
                </summary>
                <pre className="max-h-72 overflow-auto border-t border-white/[0.07] px-3 py-3 font-sans text-xs leading-5 whitespace-pre-wrap text-slate-400">
                  {metadata.retrieved_context}
                </pre>
              </details>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
