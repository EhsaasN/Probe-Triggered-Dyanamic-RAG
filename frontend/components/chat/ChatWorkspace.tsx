"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createConversation,
  deleteConversation,
  generateAssistantResponse,
  getConversation,
  listConversations,
  saveUserMessage,
} from "@/lib/chat/client";
import {
  DEFAULT_GENERATION_SETTINGS,
  type ChatMessage,
  type Conversation,
  type GenerationSettings,
} from "@/lib/chat/types";
import { getInitialConversationId } from "@/lib/chat/conversation-selection";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ChatMessageView } from "@/components/chat/ChatMessageView";
import { ChatSidebar } from "@/components/chat/ChatSidebar";
import { GenerationSettingsDialog } from "@/components/chat/GenerationSettingsDialog";
import { Icon } from "@/components/chat/Icon";

const exampleQuestions = [
  "How does the hallucination detection probe work?",
  "When does the system trigger dynamic retrieval?",
  "How is retrieved context used to improve an answer?",
];

type MessageFailure = {
  message: string;
  persisted: boolean;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function updateConversationUrl(conversationId: string | null) {
  const url = new URL(window.location.href);
  if (conversationId) {
    url.searchParams.set("conversationId", conversationId);
  } else {
    url.searchParams.delete("conversationId");
  }
  window.history.replaceState(null, "", url);
}

export function ChatWorkspace() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [email, setEmail] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState("");
  const [settings, setSettings] = useState<GenerationSettings>(
    DEFAULT_GENERATION_SETTINGS,
  );
  const [sidebarError, setSidebarError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [conversationError, setConversationError] = useState<string | null>(
    null,
  );
  const [messageFailures, setMessageFailures] = useState<
    Record<string, MessageFailure>
  >({});
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversationRequestRef = useRef(0);
  const didRestoreConversationRef = useRef(false);

  const selectedConversation =
    conversations.find((conversation) => conversation.id === selectedId) ??
    null;

  useEffect(() => {
    let active = true;
    listConversations()
      .then((result) => {
        if (!active) return;
        setConversations(result.conversations);
        setEmail(result.email);
        setSidebarError(null);
      })
      .catch((error: unknown) => {
        if (active) setSidebarError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setIsLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isGenerating]);

  const handleSelectConversation = useCallback(
    async (conversationId: string) => {
      if (isSubmitting || isGenerating) return;

      const requestId = ++conversationRequestRef.current;
      setSelectedId(conversationId);
      updateConversationUrl(conversationId);
      setMessages([]);
      setMessageFailures({});
      setConversationError(null);
      setPageError(null);
      setIsLoadingConversation(true);
      setMobileSidebarOpen(false);

      try {
        const result = await getConversation(conversationId);
        if (conversationRequestRef.current !== requestId) return;
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === result.conversation.id
              ? result.conversation
              : conversation,
          ),
        );
        setMessages(result.messages);
        const answeredMessageIds = new Set(
          result.messages
            .filter(
              (message) =>
                message.role === "assistant" && message.reply_to_message_id,
            )
            .map((message) => message.reply_to_message_id),
        );
        setMessageFailures(
          Object.fromEntries(
            result.messages
              .filter(
                (message) =>
                  message.role === "user" &&
                  !answeredMessageIds.has(message.id),
              )
              .map((message) => [
                message.id,
                {
                  message:
                    "No response was saved for this prompt. You can safely retry it.",
                  persisted: true,
                },
              ]),
          ),
        );
      } catch (error) {
        if (conversationRequestRef.current === requestId) {
          setConversationError(getErrorMessage(error));
        }
      } finally {
        if (conversationRequestRef.current === requestId) {
          setIsLoadingConversation(false);
        }
      }
    },
    [isGenerating, isSubmitting],
  );

  useEffect(() => {
    if (isLoadingHistory || didRestoreConversationRef.current) return;

    didRestoreConversationRef.current = true;
    const requestedId = new URLSearchParams(window.location.search).get(
      "conversationId",
    );
    const conversationId = getInitialConversationId(
      conversations,
      requestedId,
    );
    if (conversationId) {
      void handleSelectConversation(conversationId);
    }
  }, [conversations, handleSelectConversation, isLoadingHistory]);

  async function handleNewConversation() {
    if (isCreatingConversation || isSubmitting || isGenerating) return;

    conversationRequestRef.current += 1;
    setIsCreatingConversation(true);
    setPageError(null);
    try {
      const conversation = await createConversation();
      setConversations((current) => [conversation, ...current]);
      setSelectedId(conversation.id);
      updateConversationUrl(conversation.id);
      setMessages([]);
      setConversationError(null);
      setMessageFailures({});
      setDraft("");
      setMobileSidebarOpen(false);
    } catch (error) {
      setPageError(getErrorMessage(error));
    } finally {
      setIsCreatingConversation(false);
    }
  }

  async function handleDeleteConversation(conversation: Conversation) {
    if (isSubmitting || isGenerating) return;
    const confirmed = window.confirm(
      `Delete "${conversation.title}" and all of its messages? This cannot be undone.`,
    );
    if (!confirmed) return;

    setPageError(null);
    try {
      await deleteConversation(conversation.id);
      setConversations((current) =>
        current.filter((item) => item.id !== conversation.id),
      );
      if (selectedId === conversation.id) {
        conversationRequestRef.current += 1;
        setSelectedId(null);
        updateConversationUrl(null);
        setMessages([]);
        setConversationError(null);
      }
    } catch (error) {
      setPageError(getErrorMessage(error));
    }
  }

  async function submitMessage(
    text = draft,
    retry?: { message?: ChatMessage },
  ) {
    const prompt = text.trim();
    if (!prompt || isSubmitting || isGenerating) return;

    setIsSubmitting(true);
    setPageError(null);
    setConversationError(null);

    let conversationId = selectedId;
    if (!conversationId) {
      try {
        const conversation = await createConversation();
        conversationId = conversation.id;
        setConversations((current) => [conversation, ...current]);
        setSelectedId(conversation.id);
        updateConversationUrl(conversation.id);
      } catch (error) {
        setPageError(getErrorMessage(error));
        setIsSubmitting(false);
        return;
      }
    }

    const optimisticId = retry?.message?.id ?? crypto.randomUUID();
    if (!retry?.message) {
      const optimisticMessage: ChatMessage = {
        id: optimisticId,
        conversation_id: conversationId,
        user_id: "",
        role: "user",
        content: prompt,
        created_at: new Date().toISOString(),
        reply_to_message_id: null,
        metadata: null,
      };
      setMessages((current) => [...current, optimisticMessage]);
    }
    setMessageFailures((current) => {
      const next = { ...current };
      if (retry?.message) delete next[retry.message.id];
      return next;
    });

    let savedMessage: ChatMessage;
    try {
      const result = await saveUserMessage({
        conversationId,
        messageId: optimisticId,
        content: prompt,
      });
      savedMessage = result.message;
    } catch (error) {
      setMessageFailures((current) => ({
        ...current,
        [optimisticId]: {
          message: getErrorMessage(error),
          persisted: false,
        },
      }));
      setIsGenerating(false);
      setIsSubmitting(false);
      return;
    }

    setMessages((current) =>
      current.some((message) => message.id === optimisticId)
        ? current.map((message) =>
            message.id === optimisticId ? savedMessage : message,
          )
        : [...current, savedMessage],
    );
    setMessageFailures((current) => {
      const next = { ...current };
      delete next[optimisticId];
      return next;
    });
    if (draft.trim() === prompt) setDraft("");
    setConversations((current) =>
      current
        .map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                title:
                  conversation.title === "New chat"
                    ? prompt.replace(/\s+/g, " ").slice(0, 60)
                    : conversation.title,
                updated_at: savedMessage.created_at,
              }
            : conversation,
        )
        .sort(
          (left, right) =>
            Date.parse(right.updated_at) - Date.parse(left.updated_at),
        ),
    );

    setIsSubmitting(false);
    setIsGenerating(true);
    try {
      const result = await generateAssistantResponse({
        conversationId,
        messageId: optimisticId,
        settings,
      });

      setMessages((current) => [
        ...current.filter(
          (message) => message.id !== result.assistantMessage.id,
        ),
        result.assistantMessage,
      ]);
      setMessageFailures((current) => {
        const next = { ...current };
        delete next[optimisticId];
        return next;
      });
      setConversations((current) =>
        current
          .map((conversation) =>
            conversation.id === conversationId
              ? {
                  ...conversation,
                  updated_at: result.assistantMessage.created_at,
                }
              : conversation,
          )
          .sort(
            (left, right) =>
              Date.parse(right.updated_at) - Date.parse(left.updated_at),
          ),
      );
    } catch (error) {
      setMessageFailures((current) => ({
        ...current,
        [optimisticId]: {
          message: getErrorMessage(error),
          persisted: true,
        },
      }));
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleRetry(message: ChatMessage) {
    const failure = messageFailures[message.id];
    if (!failure || isSubmitting || isGenerating) return;

    await submitMessage(message.content, {
      message,
    });
  }

  const isEmptyConversation =
    !isLoadingHistory &&
    !isLoadingConversation &&
    messages.length === 0 &&
    !conversationError;

  return (
    <div className="flex h-[100dvh] min-h-[560px] overflow-hidden bg-[#090d14] text-slate-100">
      {mobileSidebarOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          type="button"
        />
      )}
      <ChatSidebar
        conversations={conversations}
        email={email}
        error={sidebarError}
        filter={filter}
        isLoading={isLoadingHistory}
        mobileOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
        onDelete={(conversation) => void handleDeleteConversation(conversation)}
        onFilterChange={setFilter}
        onNewChat={() => void handleNewConversation()}
        onSelect={(id) => void handleSelectConversation(id)}
        onSettings={() => setSettingsOpen(true)}
        selectedId={selectedId}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[62px] shrink-0 items-center justify-between border-b border-white/[0.06] px-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white md:hidden"
              onClick={() => setMobileSidebarOpen(true)}
              type="button"
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-200">
                {selectedConversation?.title ?? "New conversation"}
              </p>
              <p className="text-[10px] text-slate-500">
                Probe-triggered retrieval workspace
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-200/70" />
            <span className="text-[10px] font-medium tracking-wide text-slate-400">
              SERVER-SIDE GENERATION
            </span>
          </div>
        </header>

        {pageError && (
          <div
            className="mx-4 mt-3 rounded-xl border border-rose-300/15 bg-rose-300/[0.06] px-4 py-3 text-sm text-rose-100 sm:mx-7"
            role="alert"
          >
            {pageError}
            <button
              aria-label="Dismiss error"
              className="ml-3 text-rose-100/70 hover:text-white"
              onClick={() => setPageError(null)}
              type="button"
            >
              ×
            </button>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full max-w-3xl flex-col px-4 pb-8 pt-6 sm:px-7">
            {isLoadingConversation && (
              <div className="flex flex-1 items-center justify-center gap-3 text-sm text-slate-400">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-200/20 border-t-cyan-200" />
                Loading conversation…
              </div>
            )}

            {conversationError && (
              <div
                className="my-auto rounded-2xl border border-rose-300/15 bg-rose-300/[0.06] p-5 text-sm text-rose-100"
                role="alert"
              >
                <p>{conversationError}</p>
                <button
                  className="mt-3 font-semibold text-cyan-200 hover:text-cyan-100"
                  onClick={() =>
                    selectedId && void handleSelectConversation(selectedId)
                  }
                  type="button"
                >
                  Try loading again
                </button>
              </div>
            )}

            {isEmptyConversation && (
              <section className="my-auto py-12">
                <div className="mx-auto max-w-2xl text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-200/15 bg-gradient-to-br from-cyan-300/15 to-blue-400/10 text-cyan-100 shadow-lg shadow-cyan-950/20">
                    <Icon name="sparkles" className="h-7 w-7" />
                  </span>
                  <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200/80">
                    Probe Triggered Dynamic RAG
                  </p>
                  <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                    Ask with confidence.
                  </h1>
                  <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-400">
                    The model generates an answer and a hallucination-detection
                    probe can trigger dynamic retrieval when needed. Retrieved
                    context and the final result are shown together.
                  </p>
                </div>
                <div className="mx-auto mt-9 grid max-w-2xl gap-3 sm:grid-cols-3">
                  {exampleQuestions.map((question) => (
                    <button
                      className="group rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 text-left transition hover:border-cyan-200/25 hover:bg-cyan-200/[0.04] disabled:opacity-50"
                      disabled={isSubmitting || isGenerating}
                      key={question}
                      onClick={() => void submitMessage(question)}
                      type="button"
                    >
                      <Icon
                        name="sparkles"
                        className="h-4 w-4 text-cyan-200/70 transition group-hover:text-cyan-100"
                      />
                      <span className="mt-4 block text-xs leading-5 text-slate-300">
                        {question}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-6 text-center text-[11px] text-slate-600">
                  Conversation history is private to your account.
                </p>
              </section>
            )}

            {messages.length > 0 && (
              <div className="space-y-7">
                {messages.map((message) => (
                  <ChatMessageView
                    failure={messageFailures[message.id]}
                    isGenerating={isSubmitting || isGenerating}
                    key={message.id}
                    message={message}
                    onRetry={(item) => void handleRetry(item)}
                  />
                ))}
                {isGenerating && (
                  <div
                    aria-live="polite"
                    className="flex items-center gap-3 text-sm text-slate-400"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-cyan-300/15 bg-cyan-300/10">
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cyan-200/20 border-t-cyan-200" />
                    </span>
                    The model is generating. This may take a little while…
                  </div>
                )}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <ChatComposer
          disabled={isSubmitting || isGenerating || isLoadingConversation}
          onChange={setDraft}
          onSubmit={() => void submitMessage()}
          value={draft}
        />
      </main>

      {settingsOpen && (
        <GenerationSettingsDialog
          onChange={setSettings}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
        />
      )}
    </div>
  );
}
