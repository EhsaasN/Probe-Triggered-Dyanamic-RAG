import assert from "node:assert/strict";
import { test } from "node:test";
import {
  validatePublicSupabaseEnvironment,
  validatePublishableKey,
  validateSupabaseProjectUrl,
  validateAppUrl,
} from "../../lib/supabase/security";
import {
  getAuthCallbackRedirectUrl,
} from "../../lib/auth/callback-redirect";
import {
  createSupabaseFetchWithTimeout,
  waitForSupabase,
} from "../../lib/supabase/fetch";
import { GET as authCallback } from "../../app/auth/callback/route";

test("aborts a Supabase request when its timeout expires", async () => {
  const originalFetch = globalThis.fetch;
  let requestSignal: AbortSignal | undefined;

  globalThis.fetch = ((_input, init) =>
    new Promise<Response>((_resolve, reject) => {
      requestSignal = init?.signal as AbortSignal;
      const rejectIfAborted = () => reject(requestSignal?.reason);
      if (requestSignal.aborted) {
        rejectIfAborted();
      } else {
        requestSignal.addEventListener("abort", rejectIfAborted, {
          once: true,
        });
      }
    })) as typeof fetch;

  try {
    await assert.rejects(
      createSupabaseFetchWithTimeout(5)("https://project.supabase.co"),
      { name: "TimeoutError" },
    );
    assert.equal(requestSignal?.aborted, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("returns a timeout result when a Supabase operation exceeds its limit", async () => {
  const result = await waitForSupabase(new Promise<never>(() => {}), 5);

  assert.deepEqual(result, { status: "timeout" });
});

test("accepts only a publishable key and approved public Supabase variables", () => {
  const config = validatePublicSupabaseEnvironment({
    NODE_ENV: "production",
    NEXT_PUBLIC_SUPABASE_URL: "https://project.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_key",
  });

  assert.equal(config.url, "https://project.supabase.co");
  assert.equal(config.key, "sb_publishable_test_key");
  assert.throws(
    () => validatePublishableKey("sb_secret_test_key"),
    /publishable key/,
  );
  assert.throws(
    () =>
      validatePublicSupabaseEnvironment({
        NODE_ENV: "production",
        NEXT_PUBLIC_SUPABASE_URL: "https://project.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_key",
        NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: "misconfigured",
      }),
    /Remove unsupported NEXT_PUBLIC Supabase variables/,
  );
  assert.throws(
    () =>
      validatePublicSupabaseEnvironment({
        NODE_ENV: "production",
        NEXT_PUBLIC_SUPABASE_URL: "https://project.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_key",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "legacy-key-variable",
      }),
    /Remove unsupported NEXT_PUBLIC Supabase variables/,
  );
});

test("requires HTTPS in production and permits HTTP only on local development hosts", () => {
  assert.equal(
    validateSupabaseProjectUrl(
      "https://project.supabase.co",
      "production",
    ),
    "https://project.supabase.co",
  );
  assert.equal(
    validateSupabaseProjectUrl("http://localhost:54321", "development"),
    "http://localhost:54321",
  );
  assert.throws(
    () =>
      validateSupabaseProjectUrl(
        "http://project.supabase.co",
        "production",
      ),
    /must use HTTPS/,
  );
  assert.throws(
    () =>
      validateSupabaseProjectUrl(
        "http://project.supabase.co",
        "development",
      ),
    /must use HTTPS/,
  );
  assert.throws(
    () => validateSupabaseProjectUrl("http://localhost:54321", "production"),
    /must use HTTPS/,
  );
});

test("rejects malformed, non-HTTP, or non-origin Supabase URLs", () => {
  for (const url of [
    "not-a-url",
    "ftp://project.supabase.co",
    "https://user:password@project.supabase.co",
    "https://project.supabase.co/rest/v1",
    "https://project.supabase.co/?apikey=value",
  ]) {
    assert.throws(
      () => validateSupabaseProjectUrl(url, "production"),
      (error) => error instanceof Error,
      url,
    );
  }
});

test("validates the callback origin and keeps localhost fallback development-only", () => {
  assert.equal(
    validateAppUrl("https://app.example.com/", "production"),
    "https://app.example.com",
  );
  assert.equal(validateAppUrl(undefined, "development"), "http://localhost:3000");
  assert.throws(
    () => validateAppUrl(undefined, "production"),
    /must be set/,
  );
  assert.throws(
    () => validateAppUrl("http://attacker.example", "development"),
    /must use HTTPS/,
  );
  assert.throws(
    () => validateAppUrl("https://app.example.com/elsewhere", "production"),
    /must be an origin/,
  );
});

test("builds callback redirects only on the configured application origin", () => {
  const success = getAuthCallbackRedirectUrl(
    "https://app.example.com",
    "success",
  );
  const failure = getAuthCallbackRedirectUrl(
    "https://app.example.com",
    "failure",
  );

  assert.equal(success.origin, "https://app.example.com");
  assert.equal(success.pathname, "/chat");
  assert.equal(failure.origin, "https://app.example.com");
  assert.equal(failure.pathname, "/login");
  assert.equal(failure.searchParams.get("error"), "email-confirmation");
  assert.throws(
    () =>
      getAuthCallbackRedirectUrl(
        "https://app.example.com/untrusted-path",
        "success",
      ),
    /configured app origin/,
  );
});

test("ignores untrusted callback hosts and destination parameters", async () => {
  const previousAppUrl = process.env.NEXT_PUBLIC_APP_URL;
  process.env.NEXT_PUBLIC_APP_URL = "https://app.example.com";

  try {
    const response = await authCallback(
      new Request(
        "https://attacker.example/auth/callback?next=https%3A%2F%2Fevil.example",
      ),
    );

    assert.equal(
      response.headers.get("location"),
      "https://app.example.com/login?error=email-confirmation",
    );
  } finally {
    if (previousAppUrl === undefined) {
      delete process.env.NEXT_PUBLIC_APP_URL;
    } else {
      process.env.NEXT_PUBLIC_APP_URL = previousAppUrl;
    }
  }
});
