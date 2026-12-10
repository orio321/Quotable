import { clearSession, readSession, revokeToken } from "@/lib/youtube-session";

/** POST /api/youtube/disconnect: revoke the token and forget it. */
export async function POST() {
  const session = await readSession();
  if (session) await revokeToken(session.refreshToken ?? session.accessToken);
  await clearSession();
  return Response.json({ ok: true });
}
