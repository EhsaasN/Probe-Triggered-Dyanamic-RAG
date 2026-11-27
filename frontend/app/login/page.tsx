import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

async function LoginPageContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error: queryError } = await searchParams;

  return <LoginForm confirmationError={queryError === "email-confirmation"} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense fallback={<AuthPageFallback />}>
      <LoginPageContent searchParams={searchParams} />
    </Suspense>
  );
}

function AuthPageFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 text-slate-300">
      Checking your session...
    </main>
  );
}
