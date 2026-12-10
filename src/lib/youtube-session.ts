import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

/**
 * Optional "Apply to YouTube" support.
 * Google OAuth (youtube.force-ssl scope). Tokens are kept in an encrypted,
 * httpOnly cookie (AES-256-GCM, key derived from SESSION_SECRET), so there
 * is no database to run.
 */

const SESSION_COOKIE = "lt_yt";
export const STATE_COOKIE = "lt_oauth_state";
const SCOPE = "https://www.googleapis.com/auth/youtube.force-ssl";

export interface YtSession {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
  channelId: string;
  channelTitle: string;
}

export function oauthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.SESSION_SECRET &&
      process.env.SESSION_SECRET.length >= 16,
  );
}

export function appOrigin(request: Request): string {
  return process.env.APP_URL?.replace(/\/$/, "") || new URL(request.url).origin;
}

export function redirectUri(request: Request): string {
  return `${appOrigin(request)}/api/youtube/callback`;
}

export function googleAuthUrl(request: Request, state: string): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  url.searchParams.set("redirect_uri", redirectUri(request));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", SCOPE);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("state", state);
  return url.toString();
}

function key(): Buffer {
  return crypto.createHash("sha256").update(process.env.SESSION_SECRET ?? "").digest();
}

export function seal(data: unknown): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString("base64url");
}

export function unseal<T>(token: string): T | null {
  try {
    const raw = Buffer.from(token, "base64url");
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const enc = raw.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
    return JSON.parse(dec) as T;
  } catch {
    return null;
  }
}

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export async function readSession(): Promise<YtSession | null> {
  if (!oauthConfigured()) return null;
  const jar = await cookies();
  const value = jar.get(SESSION_COOKIE)?.value;
  return value ? unseal<YtSession>(value) : null;
}

export async function writeSession(session: YtSession): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, seal(session), { ...cookieOptions, maxAge: 60 * 60 * 24 * 30 });
}

export async function clearSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

interface TokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  error?: string;
  error_description?: string;
}

async function tokenRequest(params: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      ...params,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const body = (await res.json()) as TokenResponse;
  if (!res.ok || body.error) throw new Error(body.error_description || body.error || "Google token request failed");
  return body;
}

export function exchangeCode(code: string, request: Request) {
  return tokenRequest({ code, grant_type: "authorization_code", redirect_uri: redirectUri(request) });
}

/** Returns a session with a valid access token, refreshing it if needed. */
export async function activeSession(): Promise<YtSession | null> {
  const session = await readSession();
  if (!session) return null;
  if (session.expiresAt - 60_000 > Date.now()) return session;
  if (!session.refreshToken) return null;
  try {
    const t = await tokenRequest({ refresh_token: session.refreshToken, grant_type: "refresh_token" });
    const next: YtSession = { ...session, accessToken: t.access_token, expiresAt: Date.now() + t.expires_in * 1000 };
    await writeSession(next);
    return next;
  } catch {
    return null;
  }
}

export async function revokeToken(token: string): Promise<void> {
  await fetch("https://oauth2.googleapis.com/revoke", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token }),
    cache: "no-store",
  }).catch(() => undefined);
}
