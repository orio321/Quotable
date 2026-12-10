import { z } from "zod";
import { detectProfile } from "@/lib/audit/detect";
import { fetchPublicMeta } from "@/lib/audit/public-meta";
import type { ChannelSnapshot } from "@/lib/audit/types";
import { fetchYouTubeSnapshot, YouTubeError } from "@/lib/audit/youtube";
import { PLATFORMS } from "@/lib/platforms";
import { rateLimit } from "@/lib/rate-limit";
import { activeSession } from "@/lib/youtube-session";

export const maxDuration = 60;

const BodySchema = z.object({ url: z.string().trim().min(2).max(500) });

/**
 * POST /api/audit  { url }
 * YouTube: fetches the channel and recent videos through the YouTube Data
 * API. Other networks: reads public Open Graph tags (best effort) and asks
 * the user to complete the snapshot by hand.
 */
export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Paste a channel or profile link." }, { status: 400 });

  const limit = rateLimit(request, "audit");
  if (!limit.ok) return Response.json({ error: "Too many audits. Try again later." }, { status: 429 });

  const detected = detectProfile(parsed.data.url);
  if ("error" in detected) return Response.json({ error: detected.error }, { status: 400 });

  if (detected.platform === "youtube" && detected.youtube) {
    const apiKey = process.env.YOUTUBE_API_KEY?.trim();
    const session = apiKey ? null : await activeSession();
    if (!apiKey && !session) {
      return Response.json({
        needsSetup: true,
        platform: "youtube",
        message:
          "To read YouTube channels, add YOUTUBE_API_KEY to .env.local (free from Google Cloud) or connect your YouTube account. Meanwhile, try the sample channel.",
      });
    }
    try {
      const snapshot = await fetchYouTubeSnapshot(detected.youtube, apiKey ? { apiKey } : { accessToken: session!.accessToken });
      return Response.json({ snapshot, needsManual: false });
    } catch (error) {
      if (error instanceof YouTubeError) {
        const quota = error.reason === "quotaExceeded" || error.reason === "dailyLimitExceeded";
        const message = quota
          ? "YouTube API quota is used up for today. Try again tomorrow or use another API key."
          : error.status === 400 && /api key/i.test(error.message)
            ? "The YouTube API key is invalid. Check YOUTUBE_API_KEY."
            : error.message;
        return Response.json({ error: message }, { status: error.status === 404 ? 404 : 502 });
      }
      console.error("[audit] youtube fetch failed", error);
      return Response.json({ error: "Couldn't load that channel. Try again." }, { status: 502 });
    }
  }

  // Instagram, TikTok, Facebook, X, LinkedIn
  const meta = await fetchPublicMeta(detected.url, detected.platform);
  let description = meta.description ?? "";
  let followers: number | undefined;
  const followerMatch = description.match(/([\d.,]+[KMkm]?)\s+Followers/);
  if (followerMatch) {
    const raw = followerMatch[1].replace(/,/g, "");
    const mult = /k$/i.test(raw) ? 1e3 : /m$/i.test(raw) ? 1e6 : 1;
    followers = Math.round(parseFloat(raw) * mult) || undefined;
  }
  // Instagram/TikTok OG text is a stats line, not the bio.
  if (/Followers|Following|Likes\b|See Instagram photos/i.test(description)) description = "";

  const snapshot: ChannelSnapshot = {
    platform: detected.platform,
    source: "public-page",
    url: detected.url,
    handle: detected.handle,
    name: (meta.title ?? "").replace(/\s*[(•|].*$/, "").trim() || detected.handle?.replace(/^@/, "") || "",
    description,
    avatar: meta.image,
    stats: followers ? { followers } : undefined,
    posts: [],
    fetchedAt: new Date().toISOString(),
    notes: [
      `${PLATFORMS[detected.platform].label} doesn't share full profile data with other apps, so fill in or check the fields below. Paste a few recent captions to audit your posts too.`,
    ],
  };
  return Response.json({ snapshot, needsManual: true });
}
