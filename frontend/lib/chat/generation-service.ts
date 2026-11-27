import type {
  GenerationResponse,
  GenerationSettings,
} from "@/lib/chat/types";

export class GenerationServiceError extends Error {
  constructor(
    message: string,
    readonly kind: "configuration" | "timeout" | "unavailable" | "response",
  ) {
    super(message);
    this.name = "GenerationServiceError";
  }
}

function getGenerateUrl() {
  const baseUrl = process.env.FASTAPI_BASE_URL;
  const generatePath = process.env.FASTAPI_GENERATE_PATH ?? "/generate";
  const apiSecret = process.env.FASTAPI_API_SECRET;

  if (!baseUrl || !apiSecret || !generatePath.startsWith("/")) {
    throw new GenerationServiceError(
      "The model service is not configured.",
      "configuration",
    );
  }

  try {
    const parsedBaseUrl = new URL(baseUrl);
    if (
      !["http:", "https:"].includes(parsedBaseUrl.protocol) ||
      parsedBaseUrl.username ||
      parsedBaseUrl.password
    ) {
      throw new Error("Invalid model service URL.");
    }

    return new URL(generatePath, parsedBaseUrl.origin).toString();
  } catch {
    throw new GenerationServiceError(
      "The model service is not configured correctly.",
      "configuration",
    );
  }
}

function parseGenerationResponse(value: unknown): GenerationResponse | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const response = value as Record<string, unknown>;
  const context = response.retrieved_context;
  if (
    typeof response.original_prompt !== "string" ||
    typeof response.final_output !== "string" ||
    typeof response.intercepted !== "boolean" ||
    (typeof context !== "string" && context !== null && context !== undefined)
  ) {
    return null;
  }

  return {
    original_prompt: response.original_prompt,
    final_output: response.final_output,
    intercepted: response.intercepted,
    retrieved_context: typeof context === "string" ? context : null,
  };
}

export async function generateAnswer(
  prompt: string,
  settings: GenerationSettings,
): Promise<GenerationResponse> {
  const url = getGenerateUrl();
  const apiSecret = process.env.FASTAPI_API_SECRET;
  if (!apiSecret) {
    throw new GenerationServiceError(
      "The model service is not configured.",
      "configuration",
    );
  }
  let response: Response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-FastAPI-API-Secret": apiSecret,
      },
      body: JSON.stringify({ prompt, ...settings }),
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new GenerationServiceError(
        "The model took too long to respond. Your message is saved; you can retry it.",
        "timeout",
      );
    }

    throw new GenerationServiceError(
      "The model service could not be reached. Your message is saved; you can retry it.",
      "unavailable",
    );
  }

  if (!response.ok) {
    throw new GenerationServiceError(
      "The model service could not complete this request. Your message is saved; you can retry it.",
      "unavailable",
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new GenerationServiceError(
      "The model service returned an unreadable response. Your message is saved; you can retry it.",
      "response",
    );
  }

  const generated = parseGenerationResponse(payload);
  if (!generated) {
    throw new GenerationServiceError(
      "The model service returned an unexpected response. Your message is saved; you can retry it.",
      "response",
    );
  }

  return generated;
}
