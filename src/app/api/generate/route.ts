import { AIError, AI_MODEL, aiConfigured, requestApiKey, structuredCall } from "@/lib/ai";
import { buildDemoPack } from "@/lib/demo";
import { GENERATE_SYSTEM, generateUserPrompt } from "@/lib/prompts";
import { rateLimit } from "@/lib/rate-limit";
import {
  ContentPackSchema,
  GENERATE_STAGES,
  STAGE_MARKERS,
  StudioRequestSchema,
  type GenerateEvent,
} from "@/lib/schema";

export const maxDuration = 300;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * POST /api/generate
 * Body: StudioRequest. Streams NDJSON GenerateEvents: start, stage…,
 * progress…, then result (or error).
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a JSON body." }, { status: 400 });
  }
  const parsed = StudioRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const req = parsed.data;
  const userKey = requestApiKey(request);
  const useAI = Boolean(userKey) || aiConfigured();

  // Only the server's own key is rate limited; a user's key is their own budget.
  if (useAI && !userKey) {
    const limit = rateLimit(request, "generate");
    if (!limit.ok) {
      return Response.json(
        { error: `Too many generations from this network. Try again in ${Math.ceil(limit.retryAfter / 60)} minutes.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
      );
    }
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (event: GenerateEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          open = false;
        }
      };

      try {
        if (!useAI) {
          send({ type: "start", mode: "demo" });
          for (const stage of GENERATE_STAGES) {
            send({ type: "stage", stage });
            await sleep(180);
          }
          send({ type: "result", pack: buildDemoPack(req), mode: "demo" });
          return;
        }

        send({ type: "start", mode: "ai", model: AI_MODEL });
        send({ type: "stage", stage: "strategy" });
        let stageIdx = 0;
        let lastProgress = 0;

        const pack = await structuredCall({
          system: GENERATE_SYSTEM,
          user: generateUserPrompt(req),
          schema: ContentPackSchema,
          maxTokens: 48000,
          signal: request.signal,
          apiKey: userKey,
          onText: (_delta, total) => {
            for (let i = GENERATE_STAGES.length - 1; i > stageIdx; i--) {
              if (total.includes(STAGE_MARKERS[GENERATE_STAGES[i]])) {
                stageIdx = i;
                send({ type: "stage", stage: GENERATE_STAGES[i] });
                break;
              }
            }
            if (total.length - lastProgress > 300) {
              lastProgress = total.length;
              send({ type: "progress", chars: total.length });
            }
          },
        });
        send({ type: "result", pack, mode: "ai" });
      } catch (error) {
        send({ type: "error", message: error instanceof AIError ? error.message : "Generation failed. Please try again." });
      } finally {
        open = false;
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
