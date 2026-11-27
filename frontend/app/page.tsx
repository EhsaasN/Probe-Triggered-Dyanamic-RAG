export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#08111f] text-slate-100">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.07] bg-[#08111f]/90 backdrop-blur-xl">
        <nav
          aria-label="Primary navigation"
          className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8"
        >
          <a href="#" className="flex items-center gap-3" aria-label="Home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-300/10">
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-cyan-200" fill="none" aria-hidden="true">
                <path d="M12 3.5 19 7v5c0 4.2-2.8 7.3-7 8.5C7.8 19.3 5 16.2 5 12V7l7-3.5Z" stroke="currentColor" strokeWidth="1.5" />
                <path d="m8.5 12 2.2 2.2 4.8-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-tight sm:text-base">
              Probe Triggered <span className="text-cyan-200">RAG</span>
            </span>
          </a>

          <div className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
            <a className="transition hover:text-white" href="#how-it-works">How it works</a>
            <a className="transition hover:text-white" href="#features">Features</a>
            <a className="transition hover:text-white" href="#preview">Preview</a>
          </div>

          <div className="flex items-center gap-2">
            <a
              className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-200 transition hover:text-cyan-200 sm:block"
              href="/login"
            >
              Sign in
            </a>
            <a
              className="rounded-lg bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
              href="/signup"
            >
              Get started
            </a>
          </div>
        </nav>
      </header>

      <section className="relative mx-auto grid min-h-[760px] max-w-7xl items-center gap-12 px-5 pb-20 pt-28 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:pt-32">
        <div className="pointer-events-none absolute left-[-16rem] top-20 h-[32rem] w-[32rem] rounded-full bg-cyan-400/[0.055] blur-3xl" />
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/15 bg-cyan-300/[0.06] px-3 py-1.5 text-xs font-medium text-cyan-100">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
            Probe-triggered retrieval for focused answers
          </div>
          <h1 className="mt-7 max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.04em] sm:text-6xl lg:text-[4.5rem]">
            Ask clearly.
            <span className="block text-cyan-200">Retrieve only when needed.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
            Probe Triggered Dynamic RAG monitors model generation and activates live retrieval when the trained probe detects a possible hallucination-risk condition.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              className="flex h-12 items-center justify-center rounded-xl bg-cyan-300 px-6 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
              href="/signup"
            >
              Create an account
            </a>
            <a
              className="flex h-12 items-center justify-center rounded-xl border border-white/12 bg-white/[0.03] px-6 text-sm font-semibold text-slate-100 transition hover:border-cyan-300/30 hover:bg-white/[0.06]"
              href="#how-it-works"
            >
              See how it works
              <span className="ml-2" aria-hidden="true">↓</span>
            </a>
          </div>
          <p className="mt-5 text-xs leading-5 text-slate-500">
            Retrieval is condition-based; responses are not guaranteed to be factual or verified.
          </p>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[680px]">
          <div className="absolute -inset-8 rounded-[2rem] bg-cyan-300/[0.035] blur-2xl" />
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d1726] shadow-[0_30px_100px_rgba(0,0,0,0.45)]">
            <div className="flex h-12 items-center border-b border-white/[0.07] px-4">
              <div className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-300/60" />
              </div>
              <div className="ml-4 rounded-md border border-white/[0.06] bg-white/[0.03] px-3 py-1 text-[11px] text-slate-500">
                probe-triggered workspace
              </div>
            </div>

            <div className="grid min-h-[430px] sm:grid-cols-[150px_1fr]">
              <aside className="hidden border-r border-white/[0.07] p-3 sm:block">
                <div className="rounded-lg border border-cyan-300/15 bg-cyan-300/[0.07] px-3 py-2 text-xs font-medium text-cyan-100">
                  + New conversation
                </div>
                <p className="mt-5 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">Recent</p>
                <div className="mt-2 space-y-1">
                  {["Retrieval-Augmented Generation", "Hallucination probe behavior", "Dynamic context"].map((title, index) => (
                    <div key={title} className={`truncate rounded-md px-2 py-2 text-[11px] ${index === 0 ? "bg-white/[0.06] text-slate-200" : "text-slate-500"}`}>
                      {title}
                    </div>
                  ))}
                </div>
              </aside>

              <div className="flex min-w-0 flex-col">
                <div className="flex-1 space-y-5 p-4 sm:p-6">
                  <div className="ml-auto max-w-[82%] rounded-2xl rounded-tr-md bg-cyan-300 px-4 py-3 text-sm text-slate-950">
                    How does probe-triggered retrieval work?
                  </div>
                  <div className="max-w-[92%] rounded-2xl rounded-tl-md border border-white/[0.07] bg-white/[0.035] px-4 py-4">
                    <div className="mb-3 flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      <span className="text-[11px] font-medium text-slate-300">Dynamic retrieval triggered</span>
                    </div>
                    <p className="text-sm leading-6 text-slate-300">
                      The probe monitors generation. When its configured threshold condition is met, retrieval adds live context before the model produces its supported response.
                    </p>
                    <button type="button" className="mt-3 flex items-center gap-2 text-[11px] text-cyan-200">
                      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                        <path d="M5 7.5h10M5 10h10M5 12.5h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                      Retrieved context
                    </button>
                  </div>
                </div>
                <div className="m-3 mt-0 rounded-xl border border-white/[0.08] bg-[#09111d] px-4 py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-600">Ask another question...</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-300 text-slate-950">
                      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
                        <path d="M10 15V5m0 0L6.5 8.5M10 5l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-y border-white/[0.07] bg-[#0a1422] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">How it works</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Retrieval follows the model’s uncertainty signals.</h2>
          </div>

          <div className="mt-12 grid gap-3 md:grid-cols-5">
            {[
              ["01", "Question", "You submit a question through the chat interface."],
              ["02", "Generate", "The model begins producing a response."],
              ["03", "Probe", "A trained linear probe monitors internal activations."],
              ["04", "Retrieval", "The threshold condition can trigger live Tavily context."],
              ["05", "Response", "Retrieved context can be used to produce the final answer."],
            ].map(([step, title, description], index) => (
              <div key={step} className="relative rounded-xl border border-white/[0.07] bg-white/[0.025] p-5">
                {index < 4 && <span className="absolute right-[-11px] top-7 z-10 hidden h-5 w-5 items-center justify-center rounded-full border border-white/10 bg-[#0a1422] text-slate-500 md:flex">›</span>}
                <span className="font-mono text-xs text-cyan-200">{step}</span>
                <h3 className="mt-5 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[0.72fr_1.28fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">Core capabilities</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Built around visible retrieval decisions.</h2>
            <p className="mt-5 max-w-md leading-7 text-slate-400">
              The interface separates normal generation from probe-triggered regeneration and preserves the actual retrieval result.
            </p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.07] sm:grid-cols-2">
            {[
              ["01", "Probe-triggered retrieval", "Retrieval is activated by probe monitoring rather than every question."],
              ["02", "Dynamic context", "Live web context is retrieved and shown only when the response path uses it."],
              ["03", "Generation controls", "Adjust token limits, thresholds, evaluation timing, and patience."],
              ["04", "Persistent conversations", "Account-specific chat history remains organized in Supabase."],
              ["05", "Transparent responses", "The interface indicates interception and exposes retrieved context when available."],
              ["06", "Safe retry behavior", "A submitted message remains saved if model generation fails."],
            ].map(([number, title, description]) => (
              <article key={number} className="bg-[#08111f] p-6 sm:p-7">
                <span className="font-mono text-xs text-slate-600">{number}</span>
                <h3 className="mt-5 font-semibold text-slate-100">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="preview" className="border-t border-white/[0.07] bg-[#0a1422] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">Workspace preview</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">A focused place for questions and context.</h2>
          </div>
          <div className="mt-12 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#08111f] shadow-[0_30px_100px_rgba(0,0,0,0.35)]">
            <div className="flex h-12 items-center border-b border-white/[0.07] px-5">
              <span className="text-xs font-medium text-slate-400">Conversation workspace</span>
              <div className="ml-auto flex items-center gap-2 text-[11px] text-slate-500">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Session protected
              </div>
            </div>
            <div className="grid md:grid-cols-[220px_1fr]">
              <aside className="hidden border-r border-white/[0.07] p-4 md:block">
                <div className="rounded-lg border border-cyan-300/15 bg-cyan-300/[0.07] px-3 py-2.5 text-xs text-cyan-100">+ New chat</div>
                <p className="mt-6 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">Recent conversations</p>
                <div className="mt-2 space-y-1 text-xs text-slate-500">
                  <p className="rounded-md bg-white/[0.05] px-2 py-2 text-slate-300">Retrieval behavior</p>
                  <p className="px-2 py-2">Probe thresholds</p>
                  <p className="px-2 py-2">Dynamic context</p>
                </div>
              </aside>
              <div className="min-h-[360px] p-5 sm:p-8">
                <div className="mx-auto max-w-2xl space-y-5">
                  <div className="ml-auto max-w-[78%] rounded-2xl rounded-tr-md bg-cyan-300 px-4 py-3 text-sm text-slate-950">
                    What happens when the probe detects a high-risk token?
                  </div>
                  <div className="max-w-[88%] rounded-2xl rounded-tl-md border border-white/[0.08] bg-white/[0.03] p-4">
                    <p className="text-sm leading-6 text-slate-300">
                      If the configured conditions persist, generation can halt and retrieve supporting context. The interface reports that interception occurred and presents the retrieved context when available.
                    </p>
                    <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3 text-[11px] text-cyan-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                      Interception occurred · Context available
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.055] px-6 py-12 text-center sm:px-12">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Start a conversation with contextual retrieval.</h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-slate-400">
            Create an account to organize conversations, adjust generation settings, and inspect probe-triggered context.
          </p>
          <a
            className="mt-7 inline-flex h-12 items-center justify-center rounded-xl bg-cyan-300 px-6 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
            href="/signup"
          >
            Create account
          </a>
        </div>
      </section>

      <footer className="border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-sm text-slate-500 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="font-semibold text-slate-300">Probe Triggered RAG</span>
            <p className="mt-1 text-xs">Research-focused dynamic retrieval interface.</p>
          </div>
          <div className="flex gap-6">
            <a className="hover:text-slate-200" href="#how-it-works">How it works</a>
            <a className="hover:text-slate-200" href="#features">Features</a>
            <a className="hover:text-slate-200" href="/login">Sign in</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
