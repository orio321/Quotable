import "server-only";
import { PLATFORMS, type PlatformId } from "../platforms";
import { platformForHost } from "./detect";

export interface PublicMeta {
  title?: string;
  description?: string;
  image?: string;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function meta(html: string, prop: string): string | undefined {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`,
    "i",
  );
  const m = html.match(re);
  const v = m?.[1] ?? m?.[2];
  return v ? decodeEntities(v).trim() : undefined;
}

/**
 * Best-effort read of a public profile's Open Graph tags. Only fetches
 * the supported social hosts (no open proxy) and never follows redirects
 * to other hosts. Many networks serve a login wall to servers, in which
 * case this returns {} and the user fills the snapshot in by hand.
 */
export async function fetchPublicMeta(rawUrl: string, expected: PlatformId): Promise<PublicMeta> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return {};
  }
  if (url.protocol !== "https:" || platformForHost(url.hostname) !== expected) return {};

  try {
    let res = await fetch(url, {
      redirect: "manual",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; QuotableApp/1.0)",
        Accept: "text/html",
        "Accept-Language": "en",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    // Follow a single redirect, only within the same platform.
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) return {};
      const next = new URL(loc, url);
      if (next.protocol !== "https:" || platformForHost(next.hostname) !== expected) return {};
      if (/login|signin|accounts|checkpoint/i.test(next.pathname)) return {};
      res = await fetch(next, {
        redirect: "manual",
        headers: { "User-Agent": "Mozilla/5.0 (compatible; QuotableApp/1.0)", Accept: "text/html" },
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      });
    }
    if (!res.ok) return {};
    const html = (await res.text()).slice(0, 400_000);
    const title = meta(html, "og:title") ?? html.match(/<title>([^<]*)<\/title>/i)?.[1];
    const description = meta(html, "og:description") ?? meta(html, "description");
    const image = meta(html, "og:image");
    // Ignore generic login-wall text.
    const generic = new RegExp(`^(${PLATFORMS[expected].label}|log ?in|sign ?up)`, "i");
    return {
      title: title && !generic.test(title) ? decodeEntities(title).trim() : undefined,
      description: description && !/log in|sign up|create an account/i.test(description) ? description : undefined,
      image,
    };
  } catch {
    return {};
  }
}
