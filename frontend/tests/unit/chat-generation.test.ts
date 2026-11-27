import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  GenerationServiceError,
  generateAnswer,
} from "../../lib/chat/generation-service";
import { getInitialConversationId } from "../../lib/chat/conversation-selection";
import { cleanAssistantOutput } from "../../lib/chat/response-format";

const originalFetch = globalThis.fetch;
const originalBaseUrl = process.env.FASTAPI_BASE_URL;
const originalGeneratePath = process.env.FASTAPI_GENERATE_PATH;
const originalApiSecret = process.env.FASTAPI_API_SECRET;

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
  if (originalApiSecret === undefined) {
    delete process.env.FASTAPI_API_SECRET;
  } else {
    process.env.FASTAPI_API_SECRET = originalApiSecret;
  }
});

test("sends the existing /generate contract and accepts an omitted context", async () => {
  process.env.FASTAPI_BASE_URL = "http://127.0.0.1:8000";
  process.env.FASTAPI_GENERATE_PATH = "/generate";
  process.env.FASTAPI_API_SECRET = "test-server-secret";
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "http://127.0.0.1:8000/generate");
    assert.equal(init?.method, "POST");
    const headers = new Headers(init?.headers);
    assert.equal(headers.get("X-FastAPI-API-Secret"), "test-server-secret");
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
  process.env.FASTAPI_API_SECRET = "test-server-secret";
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

test("cleans echoed question and duplicate answer lines from assistant display", () => {
  const prompt = "What is the temperature in JAPAN right now?";
  const result = cleanAssistantOutput(
    `14 °C\nQ. ${prompt}\nA. 14 °C\nQ: ${prompt}`,
    prompt,
  );

  assert.equal(result, "14 °C");
});

test("keeps the requested conversation selected after refresh", () => {
  const conversations = [
    {
      id: "latest",
      title: "Latest",
      created_at: "2026-11-25T10:00:00Z",
      updated_at: "2026-11-25T10:00:00Z",
    },
    {
      id: "previous",
      title: "Previous",
      created_at: "2026-11-24T10:00:00Z",
      updated_at: "2026-11-24T10:00:00Z",
    },
  ];

  assert.equal(getInitialConversationId(conversations, "previous"), "previous");
  assert.equal(getInitialConversationId(conversations, "missing"), "latest");
});
