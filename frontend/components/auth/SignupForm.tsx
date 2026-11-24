"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  AuthField,
  AuthMessage,
  AuthPanel,
} from "@/components/auth/LoginForm";
import { AuthSubmitButton } from "@/components/auth/AuthSubmitButton";
import { signupAction, type AuthActionState } from "@/lib/auth/actions";

const initialState: AuthActionState = {};

export function SignupForm() {
  const [state, formAction] = useActionState(signupAction, initialState);

  return (
    <AuthPanel
      eyebrow="Get started"
      title="Create your account"
      description="Sign up with your email and password."
      footer={
        <>
          Already have an account?{" "}
          <Link className="font-medium text-cyan-200 hover:text-cyan-100" href="/login">
            Sign in
          </Link>
        </>
      }
    >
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
          autoComplete="new-password"
          minLength={8}
          required
        />
        <AuthField
          id="passwordConfirmation"
          label="Confirm password"
          name="passwordConfirmation"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <AuthMessage error={state.error} success={state.success} />
        <AuthSubmitButton label="Create account" pendingLabel="Creating account..." />
      </form>
    </AuthPanel>
  );
}
