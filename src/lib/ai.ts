import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

/**
 * Claude API access for Quotable.
 *
 * Credentials, in order:
 * 1. A key the user connected in the app (sent per request in the
 *    `x-anthropic-key` header, stored only in their browser).
 * 2. The server environment (ANTHROPIC_API_KEY, or an `ant auth login` profile).
 * Without either, the app writes template drafts.
 */

export const USER_KEY_HEADER = "x-anthropic-key";

/** The user's own key from the request header, if it looks like an Anthropic key. */
export function requestApiKey(request: Request): string | null {
  const key = request.headers.get(USER_KEY_HEADER)?.trim();
  return key && /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key) ? key : null;
}

export const AI_MODEL = process.env.ANTHROPIC_MODEL?.trim() || "claude-opus-5-5";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";
const EFFORTS: Effort[] = ["low", "medium", "high", "xhigh", "max"];
export const AI_EFFORT: Effort = EFFORTS.includes(process.env.ANTHROPIC_EFFORT as Effort)
  ? (process.env.ANTHROPIC_EFFORT as Effort)
  : "medium";

/** Server-side refusal fallbacks (beta). Turn off with QUOTABLE_FALLBACKS=off. */
const USE_FALLBACKS = process.env.QUOTABLE_FALLBACKS !== "off";

export function aiConfigured(): boolean {
  if (process.env.QUOTABLE_AI === "off") return false;
  return Boolean(
    process.env.ANTHROPIC_API_KEY ||
      process.env.ANTHROPIC_AUTH_TOKEN ||
      process.env.ANTHROPIC_PROFILE ||
      process.env.QUOTABLE_AI === "on",
  );
}

let client: Anthropic | null = null;
function getClient(apiKey?: string | null): Anthropic {
  // A user-supplied key gets its own short-lived client; never cached or logged.
  if (apiKey) return new Anthropic({ apiKey });
  if (!client) client = new Anthropic();
  return client;
}

/** Cheap check that a key works: reads the configured model's metadata (no tokens billed). */
export async function verifyApiKey(apiKey: string): Promise<void> {
  try {
    await getClient(apiKey).models.retrieve(AI_MODEL);
  } catch (error) {
    throw toAIError(error);
  }
}

export class AIError extends Error {
  constructor(
    message: string,
    public status = 500,
  ) {
    super(message);
  }
}

export interface StructuredCallOptions<T extends z.ZodType> {
  system: string;
  user: string;
  schema: T;
  maxTokens?: number;
  effort?: Effort;
  /** Called with each text delta as the JSON streams in */
  onText?: (delta: string, total: string) => void;
  signal?: AbortSignal;
  /** The user's own key; falls back to the server environment */
  apiKey?: string | null;
}

/**
 * One structured-output call to Claude, streamed. Returns the parsed,
 * schema-validated object.
 */
export async function structuredCall<T extends z.ZodType>(opts: StructuredCallOptions<T>): Promise<z.infer<T>> {
  const anthropic = getClient(opts.apiKey);
  let text = "";
  try {
    const stream = anthropic.beta.messages.stream(
      {
        model: AI_MODEL,
        max_tokens: opts.maxTokens ?? 32000,
        thinking: { type: "adaptive" },
        output_config: { effort: opts.effort ?? AI_EFFORT, format: zodOutputFormat(opts.schema) },
        // The system prompt is static, so it is cached across requests.
        system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: opts.user }],
        ...(USE_FALLBACKS ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      },
      { signal: opts.signal },
    );

    stream.on("text", (delta) => {
      text += delta;
      opts.onText?.(delta, text);
    });

    const message = await stream.finalMessage();

    if (message.stop_reason === "refusal") {
      throw new AIError("The model declined this request. Try rephrasing the idea.", 422);
    }
    if (message.stop_reason === "max_tokens") {
      throw new AIError("The response was cut off before it finished. Try a shorter target length.", 502);
    }

    const finalText = message.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("")
      .trim();

    let json: unknown;
    try {
      json = JSON.parse(finalText || text);
    } catch {
      throw new AIError("The AI returned malformed JSON. Please try again.", 502);
    }
    const parsed = opts.schema.safeParse(json);
    if (!parsed.success) {
      throw new AIError("The AI response didn't match the expected format. Please try again.", 502);
    }
    return parsed.data;
  } catch (error) {
    throw toAIError(error);
  }
}

function toAIError(error: unknown): AIError {
  if (error instanceof AIError) return error;
  if (error instanceof Anthropic.AuthenticationError) {
    return new AIError("Your Anthropic API key was rejected. Check that you copied the whole key, or create a new one.", 401);
  }
  if (error instanceof Anthropic.PermissionDeniedError) {
    return new AIError("This API key doesn't have access to the configured model.", 403);
  }
  if (error instanceof Anthropic.NotFoundError) {
    return new AIError(`Model "${AI_MODEL}" was not found. Check ANTHROPIC_MODEL.`, 404);
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new AIError("Rate limited by the AI provider. Wait a minute and try again.", 429);
  }
  if (error instanceof Anthropic.BadRequestError) {
    return new AIError(`The AI request was rejected: ${error.message}`, 400);
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new AIError("Couldn't reach the AI service. Check your internet connection.", 503);
  }
  if (error instanceof Anthropic.APIError) {
    return new AIError(`AI service error (${error.status ?? "unknown"}): ${error.message}`, 502);
  }
  if (error instanceof Error && error.name === "AbortError") {
    return new AIError("Request cancelled.", 499);
  }
  console.error("[ai] unexpected error", error);
  return new AIError("Something went wrong while generating. Please try again.", 500);
}
