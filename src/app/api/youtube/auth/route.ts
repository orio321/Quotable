import crypto from "node:crypto";
import { cookies } from "next/headers";
import { STATE_COOKIE, googleAuthUrl, oauthConfigured } from "@/lib/youtube-session";

/** GET /api/youtube/auth: start Google OAuth to allow "Apply to YouTube". */
export async function GET(request: Request) {
  if (!oauthConfigured()) {
    return Response.json(
      { error: "YouTube connect isn't configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and SESSION_SECRET." },
      { status: 501 },
    );
  }
  const state = crypto.randomBytes(16).toString("hex");
  const jar = await cookies();
  jar.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return Response.redirect(googleAuthUrl(request, state), 302);
}
