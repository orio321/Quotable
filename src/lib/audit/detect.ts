import { PLATFORMS, type PlatformId } from "../platforms";

export type YouTubeRef =
  | { kind: "handle"; value: string }
  | { kind: "id"; value: string }
  | { kind: "username"; value: string }
  | { kind: "custom"; value: string }
  | { kind: "video"; value: string };

export interface DetectedProfile {
  platform: PlatformId;
  url: string;
  handle?: string;
  youtube?: YouTubeRef;
}

/** Normalise user input ("@name", "youtube.com/@name", full URL) to a URL. */
export function toUrl(input: string): URL | null {
  const raw = input.trim();
  if (!raw) return null;
  if (/^@[\w.-]+$/.test(raw)) return new URL(`https://www.youtube.com/${raw}`);
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
}

export function platformForHost(hostname: string): PlatformId | null {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  for (const p of Object.values(PLATFORMS)) {
    if (p.hosts.some((h) => host === h || host.endsWith(`.${h}`))) return p.id;
  }
  return null;
}

export function detectProfile(input: string): DetectedProfile | { error: string } {
  const url = toUrl(input);
  if (!url) return { error: "That doesn't look like a link. Paste your channel or profile URL." };
  const platform = platformForHost(url.hostname);
  if (!platform) {
    return { error: "Paste a YouTube, Instagram, TikTok, Facebook, X or LinkedIn link." };
  }
  const parts = url.pathname.split("/").filter(Boolean);
  const out: DetectedProfile = { platform, url: url.toString() };

  if (platform === "youtube") {
    const host = url.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be" && parts[0]) out.youtube = { kind: "video", value: parts[0] };
    else if (url.searchParams.get("v")) out.youtube = { kind: "video", value: url.searchParams.get("v")! };
    else if (parts[0] === "shorts" && parts[1]) out.youtube = { kind: "video", value: parts[1] };
    else if (parts[0] === "live" && parts[1]) out.youtube = { kind: "video", value: parts[1] };
    else if (parts[0]?.startsWith("@")) out.youtube = { kind: "handle", value: decodeURIComponent(parts[0]) };
    else if (parts[0] === "channel" && parts[1]) out.youtube = { kind: "id", value: parts[1] };
    else if (parts[0] === "user" && parts[1]) out.youtube = { kind: "username", value: parts[1] };
    else if (parts[0] === "c" && parts[1]) out.youtube = { kind: "custom", value: parts[1] };
    else if (parts[0] && !["watch", "results", "feed", "playlist"].includes(parts[0])) out.youtube = { kind: "custom", value: parts[0] };
    else return { error: "Paste a channel link like youtube.com/@yourhandle, or a link to one of your videos." };
    if (out.youtube.kind === "handle") out.handle = out.youtube.value;
    return out;
  }

  // Other platforms: the first path segment is (usually) the handle.
  const reserved = new Set(["p", "reel", "reels", "status", "watch", "video", "in", "company", "pages", "profile.php", "share"]);
  if (platform === "linkedin" && (parts[0] === "in" || parts[0] === "company") && parts[1]) {
    out.handle = parts[1];
  } else if (platform === "facebook" && parts[0] === "profile.php") {
    out.handle = url.searchParams.get("id") ?? undefined;
  } else if (parts[0] && !reserved.has(parts[0])) {
    out.handle = decodeURIComponent(parts[0]).replace(/^@/, "");
  }
  if (out.handle && platform !== "linkedin") out.handle = `@${out.handle}`;
  return out;
}
