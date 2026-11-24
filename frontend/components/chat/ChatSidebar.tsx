"use client";

import { logoutAction } from "@/lib/auth/actions";
import type { Conversation } from "@/lib/chat/types";
import { Icon } from "@/components/chat/Icon";

type ChatSidebarProps = {
  conversations: Conversation[];
  email: string | null;
  error: string | null;
  filter: string;
  isLoading: boolean;
  mobileOpen: boolean;
  selectedId: string | null;
  onClose: () => void;
  onDelete: (conversation: Conversation) => void;
  onFilterChange: (value: string) => void;
  onNewChat: () => void;
  onSelect: (conversationId: string) => void;
  onSettings: () => void;
};

export function ChatSidebar({
  conversations,
  email,
  error,
  filter,
  isLoading,
  mobileOpen,
  selectedId,
  onClose,
  onDelete,
  onFilterChange,
  onNewChat,
  onSelect,
  onSettings,
}: ChatSidebarProps) {
  const filteredConversations = conversations.filter((conversation) =>
    conversation.title.toLowerCase().includes(filter.trim().toLowerCase()),
  );

  return (
    <aside
      className={`${
        mobileOpen ? "flex" : "hidden"
      } fixed inset-y-0 left-0 z-40 w-[292px] flex-col border-r border-white/[0.07] bg-[#0b0f17] px-4 pb-4 pt-5 md:static md:z-auto md:flex md:w-[272px] md:shrink-0`}
    >
      <div className="flex items-center justify-between px-1">
        <a href="/chat" className="flex items-center gap-3" onClick={onClose}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-300 to-blue-500 text-slate-950 shadow-lg shadow-cyan-500/10">
            <Icon name="sparkles" className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm font-semibold tracking-tight text-slate-100">
              Probe Triggered
            </span>
            <span className="block text-[11px] tracking-wide text-slate-500">
              DYNAMIC RAG
            </span>
          </span>
        </a>
        <button
          aria-label="Close sidebar"
          className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white md:hidden"
          onClick={onClose}
          type="button"
        >
          <Icon name="close" className="h-5 w-5" />
        </button>
      </div>

      <button
        className="mt-8 flex h-11 items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-wait disabled:opacity-60"
        onClick={onNewChat}
        type="button"
      >
        <Icon name="plus" className="h-4 w-4" />
        New chat
      </button>

      <label className="relative mt-5 block">
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
        />
        <input
          aria-label="Search conversations"
          className="h-10 w-full rounded-xl border border-white/[0.08] bg-white/[0.025] pl-9 pr-3 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-300/40"
          onChange={(event) => onFilterChange(event.target.value)}
          placeholder="Search conversations"
          type="search"
          value={filter}
        />
      </label>

      <div className="mt-7 flex items-center justify-between px-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Recent conversations
        </p>
        <span className="text-[10px] text-slate-600">
          {conversations.length > 0 ? conversations.length : ""}
        </span>
      </div>

      <div className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
        {isLoading && (
          <p className="px-2 py-3 text-xs text-slate-500">
            Loading your conversations…
          </p>
        )}
        {!isLoading && error && (
          <p className="rounded-lg border border-rose-400/15 bg-rose-400/[0.06] px-3 py-2 text-xs leading-5 text-rose-200">
            {error}
          </p>
        )}
        {!isLoading && !error && filteredConversations.length === 0 && (
          <p className="px-2 py-3 text-xs leading-5 text-slate-600">
            {filter ? "No conversations match your search." : "Your chats will appear here."}
          </p>
        )}
        {filteredConversations.map((conversation) => (
          <div
            className={`group flex items-center gap-1 rounded-xl pr-1 transition ${
              selectedId === conversation.id
                ? "bg-white/[0.08]"
                : "hover:bg-white/[0.04]"
            }`}
            key={conversation.id}
          >
            <button
              className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-[13px] text-slate-300"
              onClick={() => onSelect(conversation.id)}
              type="button"
            >
              {conversation.title}
            </button>
            <button
              aria-label={`Delete ${conversation.title}`}
              className="rounded-lg p-2 text-slate-500 opacity-100 transition hover:bg-rose-400/10 hover:text-rose-200 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
              onClick={() => onDelete(conversation)}
              type="button"
            >
              <Icon name="trash" className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="mt-4 border-t border-white/[0.07] pt-3">
        <button
          className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left text-sm text-slate-300 transition hover:bg-white/[0.05]"
          onClick={onSettings}
          type="button"
        >
          <Icon name="settings" className="h-4 w-4 text-slate-500" />
          Generation settings
        </button>
        <div className="mt-2 flex items-center gap-3 rounded-xl bg-white/[0.035] p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-300/10 text-xs font-semibold text-cyan-100">
            {email?.trim().charAt(0).toUpperCase() || <Icon name="user" className="h-4 w-4" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-slate-200">
              Your account
            </span>
            <span className="block truncate text-[11px] text-slate-500">
              {email ?? "Signed in"}
            </span>
          </span>
          <form action={logoutAction}>
            <button
              aria-label="Sign out"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-white"
              title="Sign out"
              type="submit"
            >
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.7"
                viewBox="0 0 24 24"
              >
                <path d="M10 17l5-5-5-5M15 12H3" />
                <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
