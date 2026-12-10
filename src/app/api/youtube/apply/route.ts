import { z } from "zod";
import { updateChannel, updateVideo, YouTubeError } from "@/lib/audit/youtube";
import { activeSession } from "@/lib/youtube-session";

const noAngles = (s: string) => !/[<>]/.test(s);

const BodySchema = z.discriminatedUnion("target", [
  z.object({
    target: z.literal("video"),
    videoId: z.string().min(1).max(64),
    title: z.string().trim().min(1).max(100).refine(noAngles, "YouTube doesn't allow < or > in titles.").optional(),
    description: z.string().max(5000).refine(noAngles, "YouTube doesn't allow < or > in descriptions.").optional(),
    tags: z
      .array(z.string().trim().min(1).max(100))
      .max(60)
      .refine((t) => t.join(",").length <= 500, "Tags must be 500 characters or fewer in total.")
      .optional(),
  }),
  z.object({
    target: z.literal("channel"),
    description: z.string().max(1000).refine(noAngles, "YouTube doesn't allow < or > here.").optional(),
    keywords: z.string().max(500).optional(),
    country: z.string().length(2).optional(),
    defaultLanguage: z.string().min(2).max(10).optional(),
  }),
]);

/** POST /api/youtube/apply: write a fix straight to the connected channel. */
export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }
  const session = await activeSession();
  if (!session) {
    return Response.json({ error: "Connect your YouTube account first." }, { status: 401 });
  }
  const body = parsed.data;
  try {
    if (body.target === "video") {
      await updateVideo(session.accessToken, session.channelId, body.videoId, {
        title: body.title,
        description: body.description,
        tags: body.tags,
      });
    } else {
      await updateChannel(session.accessToken, session.channelId, {
        description: body.description,
        keywords: body.keywords,
        country: body.country,
        defaultLanguage: body.defaultLanguage,
      });
    }
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof YouTubeError) {
      return Response.json({ error: error.message }, { status: error.status >= 400 && error.status < 600 ? error.status : 502 });
    }
    console.error("[youtube] apply failed", error);
    return Response.json({ error: "YouTube didn't accept the change. Try again." }, { status: 502 });
  }
}
