import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  GenerationServiceError,
  generateAnswer,
} from "../../lib/chat/generation-service";

const originalFetch = globalThis.fetch;
const originalBaseUrl = process.env.FASTAPI_BASE_URL;
const originalGeneratePath = process.env.FASTAPI_GENERATE_PATH;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalBaseUrl === undefined) {
    delete process.env.FASTAPI_BASE_URL;
  } else {
    process.env.FASTAPI_BASE_URL = originalBaseUrl;
  }
  if (originalGeneratePath === undefined) {
    delete process.env.FASTAPI_GENERATE_PATH;
  } else {
    process.env.FASTAPI_GENERATE_PATH = originalGeneratePath;
  }
});

test("sends the existing /generate contract and accepts an omitted context", async () => {
  process.env.FASTAPI_BASE_URL = "http://127.0.0.1:8000";
  process.env.FASTAPI_GENERATE_PATH = "/generate";
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "http://127.0.0.1:8000/generate");
    assert.equal(init?.method, "POST");
    assert.deepEqual(JSON.parse(String(init?.body)), {
      prompt: "Explain probe-triggered retrieval",
      max_new_tokens: 40,
      threshold: 65,
      min_eval_tokens: 3,
      patience: 2,
    });

    return Response.json({
      original_prompt: "Explain probe-triggered retrieval",
      final_output: "The probe may trigger retrieval.",
      intercepted: false,
    });
  };

  const result = await generateAnswer("Explain probe-triggered retrieval", {
    max_new_tokens: 40,
    threshold: 65,
    min_eval_tokens: 3,
    patience: 2,
  });

  assert.equal(result.intercepted, false);
  assert.equal(result.retrieved_context, null);
});

test("does not expose backend error details to the browser-facing service", async () => {
  process.env.FASTAPI_BASE_URL = "http://127.0.0.1:8000";
  globalThis.fetch = async () =>
    Response.json({ detail: "internal model traceback" }, { status: 500 });

  await assert.rejects(
    generateAnswer("Question", {
      max_new_tokens: 40,
      threshold: 65,
      min_eval_tokens: 3,
      patience: 2,
    }),
    (error: unknown) =>
      error instanceof GenerationServiceError &&
      error.kind === "unavailable" &&
      !error.message.includes("traceback"),
  );
});
