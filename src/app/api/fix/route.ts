import { AIError, aiConfigured, requestApiKey, structuredCall } from "@/lib/ai";
import { buildDemoFix } from "@/lib/demo-fix";
import { FIX_SYSTEM, fixUserPrompt } from "@/lib/prompts";
import { rateLimit } from "@/lib/rate-limit";
import { FixRequestSchema, FixResultSchema } from "@/lib/schema";

export const maxDuration = 120;

/**
 * POST /api/fix
 * Body: FixRequest. Returns { result: { value, notes }, mode }.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a JSON body." }, { status: 400 });
  }
  const parsed = FixRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const req = parsed.data;
  const userKey = requestApiKey(request);

  if (!userKey && !aiConfigured()) {
    return Response.json({ result: buildDemoFix(req), mode: "demo" });
  }

  if (!userKey) {
    const limit = rateLimit(request, "fix");
    if (!limit.ok) {
      return Response.json(
        { error: `Too many fixes from this network. Try again in ${Math.ceil(limit.retryAfter / 60)} minutes.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
      );
    }
  }

  try {
    const result = await structuredCall({
      system: FIX_SYSTEM,
      user: fixUserPrompt(req),
      schema: FixResultSchema,
      maxTokens: 16000,
      signal: request.signal,
      apiKey: userKey,
    });
    if (req.context.limit && result.value.length > req.context.limit) {
      result.notes.push(`Heads up: this is ${result.value.length} characters, over the ${req.context.limit} limit. Trim before publishing.`);
    }
    return Response.json({ result, mode: "ai" });
  } catch (error) {
    const err = error instanceof AIError ? error : new AIError("Fix failed. Please try again.");
    return Response.json({ error: err.message }, { status: err.status >= 400 && err.status < 600 ? err.status : 500 });
  }
}
