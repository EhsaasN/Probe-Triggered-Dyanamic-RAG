"use client";

import type { GenerationSettings } from "@/lib/chat/types";
import { Icon } from "@/components/chat/Icon";

type Props = {
  onClose: () => void;
  onChange: (settings: GenerationSettings) => void;
  settings: GenerationSettings;
};

export function GenerationSettingsDialog({
  onClose,
  onChange,
  settings,
}: Props) {
  function update<K extends keyof GenerationSettings>(
    key: K,
    value: GenerationSettings[K],
  ) {
    onChange({ ...settings, [key]: value });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="generation-settings-title"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111722] p-6 shadow-2xl shadow-black/50"
        role="dialog"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.15em] text-cyan-200">
              Personalize
            </p>
            <h2
              className="mt-2 text-xl font-semibold text-white"
              id="generation-settings-title"
            >
              Generation settings
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              These values are sent with each request to the model.
            </p>
          </div>
          <button
            aria-label="Close settings"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
            onClick={onClose}
            type="button"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-7 space-y-6">
          <label className="block">
            <span className="flex items-center justify-between text-sm font-medium text-slate-200">
              Maximum new tokens
              <span className="font-mono text-xs text-cyan-100">
                {settings.max_new_tokens}
              </span>
            </span>
            <input
              className="mt-3 w-full accent-cyan-300"
              max={512}
              min={1}
              onChange={(event) =>
                update("max_new_tokens", Number(event.target.value))
              }
              type="range"
              value={settings.max_new_tokens}
            />
            <span className="mt-1 flex justify-between text-[11px] text-slate-600">
              <span>1</span>
              <span>512</span>
            </span>
          </label>

          <label className="block">
            <span className="flex items-center justify-between text-sm font-medium text-slate-200">
              Hallucination threshold
              <span className="font-mono text-xs text-cyan-100">
                {settings.threshold}%
              </span>
            </span>
            <input
              className="mt-3 w-full accent-cyan-300"
              max={100}
              min={0}
              onChange={(event) =>
                update("threshold", Number(event.target.value))
              }
              type="range"
              value={settings.threshold}
            />
            <span className="mt-1 flex justify-between text-[11px] text-slate-600">
              <span>0%</span>
              <span>100%</span>
            </span>
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm font-medium text-slate-200">
                Minimum evaluation tokens
              </span>
              <input
                className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white outline-none focus:border-cyan-300/50"
                max={128}
                min={1}
                onChange={(event) =>
                  update(
                    "min_eval_tokens",
                    Math.min(128, Math.max(1, Number(event.target.value) || 1)),
                  )
                }
                type="number"
                value={settings.min_eval_tokens}
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-200">
                Patience
              </span>
              <input
                className="mt-2 h-10 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-sm text-white outline-none focus:border-cyan-300/50"
                max={32}
                min={1}
                onChange={(event) =>
                  update(
                    "patience",
                    Math.min(32, Math.max(1, Number(event.target.value) || 1)),
                  )
                }
                type="number"
                value={settings.patience}
              />
            </label>
          </div>
        </div>

        <div className="mt-7 flex justify-end">
          <button
            className="rounded-xl bg-cyan-300 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
            onClick={onClose}
            type="button"
          >
            Done
          </button>
        </div>
      </section>
    </div>
  );
}
