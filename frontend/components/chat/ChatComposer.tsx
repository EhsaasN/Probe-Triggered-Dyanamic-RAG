"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { Icon } from "@/components/chat/Icon";

type Props = {
  disabled: boolean;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

export function ChatComposer({ disabled, value, onChange, onSubmit }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
  }, [value]);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      onSubmit();
    }
  }

  return (
    <div className="border-t border-white/[0.06] bg-[#090d14]/95 px-4 pb-4 pt-3 backdrop-blur-xl sm:px-7 sm:pb-6">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-white/[0.11] bg-[#111722] p-2 shadow-lg shadow-black/10 transition focus-within:border-cyan-300/35">
          <textarea
            aria-label="Message Probe RAG"
            className="max-h-40 min-h-12 w-full resize-none bg-transparent px-3 py-2.5 text-sm leading-6 text-slate-100 outline-none placeholder:text-slate-500"
            disabled={disabled}
            maxLength={10_000}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question…"
            ref={textareaRef}
            rows={1}
            value={value}
          />
          <div className="flex items-center justify-between px-2 pb-1">
            <span className="text-[10px] text-slate-600">
              Enter to send · Shift + Enter for a new line
            </span>
            <button
              aria-label="Send message"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-300 text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-500"
              disabled={disabled || !value.trim()}
              onClick={onSubmit}
              type="button"
            >
              <Icon name="arrow-up" className="h-4 w-4" />
            </button>
          </div>
        </div>
        <p className="mt-2 text-center text-[10px] text-slate-600">
          Each question is sent as a standalone prompt; saved history is for reference.
        </p>
      </div>
    </div>
  );
}
