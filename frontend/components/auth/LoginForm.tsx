"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, type AuthActionState } from "@/lib/auth/actions";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";

const initialState: AuthActionState = {};

export function LoginForm({
  confirmationError = false,
}: {
  confirmationError?: boolean;
}) {
  const [state, formAction] = useActionState(loginAction, initialState);

  return (
    <AuthPanel
      eyebrow="Welcome back"
      title="Sign in to your account"
      description="Continue to your private workspace."
      footer={
        <>
          New here?{" "}
          <Link className="font-medium text-cyan-200 hover:text-cyan-100" href="/signup">
            Create an account
          </Link>
        </>
      }
    >
      {confirmationError && (
        <p
          className="mb-5 rounded-lg border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-sm text-amber-100"
          role="alert"
        >
          That confirmation link is invalid or expired. Please sign up again
          to request a new link.
        </p>
      )}
      <form action={formAction} className="space-y-5">
        <AuthField
          id="email"
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
        <AuthField
          id="password"
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={8}
          required
        />
        <AuthMessage error={state.error} success={state.success} />
        <AuthSubmitButton label="Sign in" pendingLabel="Signing in..." />
      </form>
    </AuthPanel>
  );
}

type AuthPanelProps = {
  eyebrow: string;
  title: string;
  description: string;
  footer: React.ReactNode;
  children: React.ReactNode;
};

export function AuthPanel({
  eyebrow,
  title,
  description,
  footer,
  children,
}: AuthPanelProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 py-12 text-white">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900/80 p-7 shadow-2xl shadow-cyan-950/20 sm:p-9">
        <Link
          href="/"
          className="text-sm font-semibold tracking-wide text-cyan-200"
        >
          PROBE TRIGGERED RAG
        </Link>
        <p className="mt-8 text-sm font-medium text-cyan-200">{eyebrow}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
        <div className="mt-8">{children}</div>
        <p className="mt-7 border-t border-white/10 pt-5 text-center text-sm text-slate-400">
          {footer}
        </p>
      </section>
    </main>
  );
}

export function AuthField({
  id,
  label,
  ...inputProps
}: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-200" htmlFor={id}>
        {label}
      </label>
      <input
        {...inputProps}
        id={id}
        className="h-11 w-full rounded-lg border border-white/10 bg-slate-950 px-3 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20"
      />
    </div>
  );
}

export function AuthMessage({
  error,
  success,
}: AuthActionState) {
  if (error) {
    return (
      <p className="rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-sm text-rose-200" role="alert">
        {error}
      </p>
    );
  }

  if (success) {
    return (
      <p className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-200" role="status">
        {success}
      </p>
    );
  }

  return null;
}
