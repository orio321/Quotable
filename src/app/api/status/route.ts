import { connection } from "next/server";
import { AI_MODEL, aiConfigured } from "@/lib/ai";
import { oauthConfigured, readSession } from "@/lib/youtube-session";

/** GET /api/status: which integrations are configured. No secrets. */
export async function GET() {
  // Always answer per request, so runtime env vars are read (never prerendered).
  await connection();
  const session = await readSession();
  return Response.json(
    {
      ai: aiConfigured(),
      model: aiConfigured() ? AI_MODEL : null,
      youtubeApi: Boolean(process.env.YOUTUBE_API_KEY?.trim()),
      youtubeOAuth: oauthConfigured(),
      youtube: session ? { channelId: session.channelId, title: session.channelTitle } : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
