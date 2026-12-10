import { cookies } from "next/headers";
import { myChannel } from "@/lib/audit/youtube";
import { STATE_COOKIE, appOrigin, exchangeCode, oauthConfigured, writeSession } from "@/lib/youtube-session";

/** GET /api/youtube/callback: Google redirects here after consent. */
export async function GET(request: Request) {
  const origin = appOrigin(request);
  const back = (hash: string) => Response.redirect(`${origin}/audit#${hash}`, 302);
  if (!oauthConfigured()) return back("youtube-error");

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value;
  jar.delete(STATE_COOKIE);

  if (url.searchParams.get("error") || !code || !state || !expected || state !== expected) {
    return back("youtube-error");
  }

  try {
    const tokens = await exchangeCode(code, request);
    const channel = await myChannel(tokens.access_token);
    await writeSession({
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: Date.now() + tokens.expires_in * 1000,
      channelId: channel.id,
      channelTitle: channel.title,
    });
    return back("youtube-connected");
  } catch (error) {
    console.error("[youtube] OAuth callback failed", error);
    return back("youtube-error");
  }
}
