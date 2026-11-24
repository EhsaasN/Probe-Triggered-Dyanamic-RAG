import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function ProtectedChat({ children }: { children: ReactNode }) {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error && error.name !== "AuthSessionMissingError") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-5 text-center text-white">
        <h1 className="text-xl font-semibold">Sign-in service unavailable</h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-slate-400">
          We couldn’t verify your session with Supabase. Check your connection
          and try again.
        </p>
        <Link
          className="mt-6 rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium transition hover:bg-white/5"
          href="/chat"
        >
          Try again
        </Link>
      </main>
    );
  }

  if (!data.user) {
    redirect("/login");
  }

  return children;
}

export default function ChatLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 text-slate-300">
          Checking your session...
        </main>
      }
    >
      <ProtectedChat>{children}</ProtectedChat>
    </Suspense>
  );
}
