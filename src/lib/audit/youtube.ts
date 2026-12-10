import "server-only";
import { parseIsoDuration } from "../text";
import type { YouTubeRef } from "./detect";
import type { ChannelSnapshot, PostSnapshot } from "./types";

const API = "https://www.googleapis.com/youtube/v3";

export interface YtAuth {
  apiKey?: string;
  accessToken?: string;
}

export class YouTubeError extends Error {
  constructor(
    message: string,
    public status: number,
    public reason?: string,
  ) {
    super(message);
  }
}

async function yt<T>(path: string, params: Record<string, string>, auth: YtAuth, init?: RequestInit): Promise<T> {
  const url = new URL(`${API}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const headers: Record<string, string> = { Accept: "application/json" };
  if (auth.accessToken) headers.Authorization = `Bearer ${auth.accessToken}`;
  else if (auth.apiKey) url.searchParams.set("key", auth.apiKey);
  else throw new YouTubeError("No YouTube credentials configured.", 500);

  const res = await fetch(url, {
    ...init,
    headers: { ...headers, ...(init?.body ? { "Content-Type": "application/json" } : {}) },
    cache: "no-store",
    signal: init?.signal ?? AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string; errors?: { reason?: string }[] } } | null;
    throw new YouTubeError(body?.error?.message ?? res.statusText, res.status, body?.error?.errors?.[0]?.reason);
  }
  return (await res.json()) as T;
}

interface YtThumbs {
  default?: { url: string };
  medium?: { url: string };
  high?: { url: string };
}

interface YtChannel {
  id: string;
  snippet?: {
    title: string;
    description: string;
    customUrl?: string;
    country?: string;
    defaultLanguage?: string;
    thumbnails?: YtThumbs;
  };
  brandingSettings?: {
    channel?: {
      title?: string;
      description?: string;
      keywords?: string;
      country?: string;
      defaultLanguage?: string;
      unsubscribedTrailer?: string;
    };
  };
  statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string; hiddenSubscriberCount?: boolean };
  contentDetails?: { relatedPlaylists?: { uploads?: string } };
}

interface YtVideo {
  id: string;
  snippet?: {
    title: string;
    description: string;
    tags?: string[];
    publishedAt?: string;
    channelId?: string;
    categoryId?: string;
    defaultLanguage?: string;
    defaultAudioLanguage?: string;
    thumbnails?: YtThumbs;
  };
  contentDetails?: { duration?: string; caption?: string };
  statistics?: { viewCount?: string };
}

const CHANNEL_PARTS = "snippet,brandingSettings,statistics,contentDetails";

async function channelBy(params: Record<string, string>, auth: YtAuth): Promise<YtChannel | undefined> {
  const res = await yt<{ items?: YtChannel[] }>("channels", { part: CHANNEL_PARTS, ...params }, auth);
  return res.items?.[0];
}

export async function resolveChannel(ref: YouTubeRef, auth: YtAuth): Promise<YtChannel> {
  let channel: YtChannel | undefined;
  switch (ref.kind) {
    case "handle":
      channel = await channelBy({ forHandle: ref.value }, auth);
      break;
    case "id":
      channel = await channelBy({ id: ref.value }, auth);
      break;
    case "username":
      channel = await channelBy({ forUsername: ref.value }, auth);
      break;
    case "custom": {
      channel = await channelBy({ forHandle: `@${ref.value}` }, auth);
      if (!channel) {
        const search = await yt<{ items?: { snippet?: { channelId?: string } }[] }>(
          "search",
          { part: "snippet", type: "channel", q: ref.value, maxResults: "1" },
          auth,
        );
        const id = search.items?.[0]?.snippet?.channelId;
        if (id) channel = await channelBy({ id }, auth);
      }
      break;
    }
    case "video": {
      const v = await yt<{ items?: YtVideo[] }>("videos", { part: "snippet", id: ref.value }, auth);
      const id = v.items?.[0]?.snippet?.channelId;
      if (id) channel = await channelBy({ id }, auth);
      break;
    }
  }
  if (!channel) throw new YouTubeError("Couldn't find that YouTube channel. Check the link.", 404);
  return channel;
}

function firstUrl(text: string): string | undefined {
  return text.match(/https?:\/\/[^\s)]+/i)?.[0];
}

export async function fetchYouTubeSnapshot(ref: YouTubeRef, auth: YtAuth, maxVideos = 20): Promise<ChannelSnapshot> {
  const channel = await resolveChannel(ref, auth);
  const sn = channel.snippet;
  const br = channel.brandingSettings?.channel;
  const description = br?.description ?? sn?.description ?? "";

  let posts: PostSnapshot[] = [];
  const uploads = channel.contentDetails?.relatedPlaylists?.uploads;
  if (uploads) {
    const items = await yt<{ items?: { contentDetails?: { videoId?: string } }[] }>(
      "playlistItems",
      { part: "contentDetails", playlistId: uploads, maxResults: String(Math.min(50, maxVideos)) },
      auth,
    ).catch(() => ({ items: [] }));
    const ids = (items.items ?? []).map((i) => i.contentDetails?.videoId).filter(Boolean) as string[];
    if (ids.length) {
      const videos = await yt<{ items?: YtVideo[] }>(
        "videos",
        { part: "snippet,contentDetails,statistics", id: ids.join(","), maxResults: "50" },
        auth,
      );
      posts = (videos.items ?? []).map((v) => ({
        id: v.id,
        title: v.snippet?.title ?? "",
        description: v.snippet?.description ?? "",
        tags: v.snippet?.tags ?? [],
        publishedAt: v.snippet?.publishedAt,
        durationSec: parseIsoDuration(v.contentDetails?.duration),
        hasCaptions: v.contentDetails?.caption === undefined ? null : v.contentDetails.caption === "true",
        views: v.statistics?.viewCount ? Number(v.statistics.viewCount) : undefined,
        thumbnail: v.snippet?.thumbnails?.medium?.url ?? v.snippet?.thumbnails?.default?.url,
        url: `https://www.youtube.com/watch?v=${v.id}`,
        defaultLanguage: v.snippet?.defaultLanguage ?? v.snippet?.defaultAudioLanguage,
        categoryId: v.snippet?.categoryId,
      }));
    }
  }

  const st = channel.statistics;
  return {
    platform: "youtube",
    source: "youtube-api",
    url: sn?.customUrl ? `https://www.youtube.com/${sn.customUrl}` : `https://www.youtube.com/channel/${channel.id}`,
    id: channel.id,
    handle: sn?.customUrl,
    name: sn?.title ?? br?.title ?? "",
    description,
    avatar: sn?.thumbnails?.medium?.url ?? sn?.thumbnails?.default?.url,
    website: firstUrl(description),
    keywords: br?.keywords ?? "",
    country: br?.country ?? sn?.country ?? "",
    defaultLanguage: br?.defaultLanguage ?? sn?.defaultLanguage ?? "",
    hasTrailer: br ? Boolean(br.unsubscribedTrailer) : null,
    stats: {
      subscribers: st?.hiddenSubscriberCount ? undefined : st?.subscriberCount ? Number(st.subscriberCount) : undefined,
      views: st?.viewCount ? Number(st.viewCount) : undefined,
      posts: st?.videoCount ? Number(st.videoCount) : undefined,
    },
    posts,
    fetchedAt: new Date().toISOString(),
  };
}

/* ------------------------------------------------------------------
   Writes (need an OAuth access token with youtube.force-ssl scope)
------------------------------------------------------------------- */

export async function myChannel(accessToken: string): Promise<{ id: string; title: string }> {
  const res = await yt<{ items?: YtChannel[] }>("channels", { part: "snippet", mine: "true" }, { accessToken });
  const c = res.items?.[0];
  if (!c) throw new YouTubeError("This Google account has no YouTube channel.", 404);
  return { id: c.id, title: c.snippet?.title ?? "" };
}

export interface VideoUpdate {
  title?: string;
  description?: string;
  tags?: string[];
}

/** videos.update replaces the whole snippet, so read it, merge, write it back. */
export async function updateVideo(accessToken: string, ownerChannelId: string, videoId: string, patch: VideoUpdate) {
  const auth = { accessToken };
  const res = await yt<{ items?: YtVideo[] }>("videos", { part: "snippet", id: videoId }, auth);
  const video = res.items?.[0];
  if (!video?.snippet) throw new YouTubeError("Video not found.", 404);
  if (video.snippet.channelId !== ownerChannelId) {
    throw new YouTubeError("This video belongs to a different channel than the one you connected.", 403);
  }
  const s = video.snippet;
  const snippet = {
    title: patch.title ?? s.title,
    description: patch.description ?? s.description,
    tags: patch.tags ?? s.tags ?? [],
    categoryId: s.categoryId ?? "22",
    ...(s.defaultLanguage ? { defaultLanguage: s.defaultLanguage } : {}),
    ...(s.defaultAudioLanguage ? { defaultAudioLanguage: s.defaultAudioLanguage } : {}),
  };
  await yt("videos", { part: "snippet" }, auth, { method: "PUT", body: JSON.stringify({ id: videoId, snippet }) });
}

export interface ChannelUpdate {
  description?: string;
  keywords?: string;
  country?: string;
  defaultLanguage?: string;
}

/** channels.update replaces brandingSettings, so read, merge, write back. */
export async function updateChannel(accessToken: string, ownerChannelId: string, patch: ChannelUpdate) {
  const auth = { accessToken };
  const res = await yt<{ items?: YtChannel[] }>("channels", { part: "brandingSettings", mine: "true" }, auth);
  const channel = res.items?.[0];
  if (!channel) throw new YouTubeError("Channel not found.", 404);
  if (channel.id !== ownerChannelId) throw new YouTubeError("Connected channel changed. Reconnect YouTube.", 409);
  const current = channel.brandingSettings ?? {};
  const merged = {
    ...current,
    channel: {
      ...(current.channel ?? {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      ...(patch.keywords !== undefined ? { keywords: patch.keywords } : {}),
      ...(patch.country !== undefined ? { country: patch.country } : {}),
      ...(patch.defaultLanguage !== undefined ? { defaultLanguage: patch.defaultLanguage } : {}),
    },
  };
  await yt("channels", { part: "brandingSettings" }, auth, {
    method: "PUT",
    body: JSON.stringify({ id: channel.id, brandingSettings: merged }),
  });
}
