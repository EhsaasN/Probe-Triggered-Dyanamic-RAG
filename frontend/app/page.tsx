export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 text-center text-white">
      <p className="text-sm font-semibold tracking-[0.2em] text-cyan-200">
        PROBE TRIGGERED RAG
      </p>
      <h1 className="mt-5 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
        Grounded answers, when they matter.
      </h1>
      <p className="mt-5 max-w-xl leading-7 text-slate-400">
        Sign in to continue to your private workspace, or create an account to
        get started.
      </p>
      <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:flex-row">
        <a
          className="flex h-11 flex-1 items-center justify-center rounded-lg bg-cyan-300 px-5 font-semibold text-slate-950 transition hover:bg-cyan-200"
          href="/signup"
        >
          Create account
        </a>
        <a
          className="flex h-11 flex-1 items-center justify-center rounded-lg border border-white/15 px-5 font-semibold transition hover:bg-white/5"
          href="/login"
        >
          Sign in
        </a>
      </div>
    </main>
  );
}
