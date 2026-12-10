import { AIError, AI_MODEL, requestApiKey, verifyApiKey } from "@/lib/ai";
import { rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/ai/verify  (key in the x-anthropic-key header)
 * Confirms a user's key works before the app saves it in their browser.
 * Uses the free Models endpoint, so no tokens are billed.
 */
export async function POST(request: Request) {
  const limit = rateLimit(request, "verify");
  if (!limit.ok) return Response.json({ ok: false, error: "Too many attempts. Try again later." }, { status: 429 });

  const key = requestApiKey(request);
  if (!key) {
    return Response.json(
      { ok: false, error: "That doesn't look like an Anthropic API key. It starts with “sk-ant-”." },
      { status: 400 },
    );
  }
  try {
    await verifyApiKey(key);
    return Response.json({ ok: true, model: AI_MODEL });
  } catch (error) {
    const err = error instanceof AIError ? error : new AIError("Couldn't check the key. Try again.");
    return Response.json({ ok: false, error: err.message }, { status: err.status >= 400 && err.status < 600 ? err.status : 500 });
  }
}
