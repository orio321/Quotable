import { PLATFORMS } from "../platforms";
import { nicheFromSnapshot } from "./rules";
import type { AuditIssue, ChannelSnapshot } from "./types";

/** Write a saved fix back into the working snapshot so the audit re-runs. */
export function applyFieldValue(s: ChannelSnapshot, issue: AuditIssue, value: string): ChannelSnapshot {
  const next: ChannelSnapshot = { ...s, posts: s.posts.map((p) => ({ ...p })) };
  const post = issue.postId ? next.posts.find((p) => p.id === issue.postId) : undefined;
  switch (issue.field) {
    case "channelDescription":
    case "bio":
      next.description = value;
      break;
    case "channelKeywords":
      next.keywords = value;
      break;
    case "country":
      next.country = value;
      break;
    case "defaultLanguage":
      next.defaultLanguage = value;
      break;
    case "displayName":
      next.name = value;
      break;
    case "website":
      next.website = value;
      break;
    case "location":
      next.location = value;
      break;
    case "trailer":
      next.hasTrailer = true;
      break;
    case "videoTitle":
      if (post) post.title = value;
      break;
    case "videoDescription":
    case "caption":
      if (post) post.description = value;
      break;
    case "videoTags":
      if (post) post.tags = splitTags(value);
      break;
    case "captions":
      if (post) post.hasCaptions = true;
      break;
    case "cadence":
      break;
  }
  return next;
}

export function splitTags(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((t) => t.trim().replace(/^#/, ""))
    .filter(Boolean);
}

/** Which issues can be written straight to YouTube through the API. */
export function youtubeApplyPayload(issue: AuditIssue, value: string): Record<string, unknown> | null {
  switch (issue.field) {
    case "videoTitle":
      return issue.postId ? { target: "video", videoId: issue.postId, title: value } : null;
    case "videoDescription":
      return issue.postId ? { target: "video", videoId: issue.postId, description: value } : null;
    case "videoTags":
      return issue.postId ? { target: "video", videoId: issue.postId, tags: splitTags(value) } : null;
    case "channelDescription":
      return { target: "channel", description: value };
    case "channelKeywords":
      return { target: "channel", keywords: value };
    case "country":
      return { target: "channel", country: value };
    case "defaultLanguage":
      return { target: "channel", defaultLanguage: value };
    default:
      return null;
  }
}

/** Link to the exact place in YouTube Studio, for manual fixes. */
export function studioLink(s: ChannelSnapshot, issue: AuditIssue): string | null {
  if (s.platform !== "youtube" || s.source === "sample" || s.source === "manual" || !s.id) return null;
  if (issue.postId) {
    return issue.field === "captions"
      ? `https://studio.youtube.com/video/${issue.postId}/translations`
      : `https://studio.youtube.com/video/${issue.postId}/edit`;
  }
  if (issue.field === "trailer") return `https://studio.youtube.com/channel/${s.id}/editing/sections`;
  return `https://studio.youtube.com/channel/${s.id}/editing/details`;
}

export function fixContext(s: ChannelSnapshot, issue: AuditIssue) {
  const post = issue.postId ? s.posts.find((p) => p.id === issue.postId) : undefined;
  return {
    channelName: s.name || undefined,
    niche: nicheFromSnapshot(s) || undefined,
    brand: s.name || undefined,
    website: s.website || undefined,
    location: s.location || s.country || undefined,
    title: post?.title || undefined,
    description: issue.field === "videoTitle" || issue.field === "videoTags" ? post?.description?.slice(0, 2000) || undefined : undefined,
    recentTitles: s.posts.map((p) => p.title || p.description.split("\n")[0]).filter(Boolean).slice(0, 15),
    limit: issue.limit,
  };
}

export function fixKindFor(issue: AuditIssue): string | null {
  switch (issue.field) {
    case "channelDescription":
    case "channelKeywords":
    case "videoTitle":
    case "videoDescription":
    case "videoTags":
    case "bio":
    case "displayName":
    case "caption":
      return issue.field;
    default:
      return null;
  }
}

export function platformLabel(s: ChannelSnapshot): string {
  return PLATFORMS[s.platform].label;
}

export const COUNTRIES: [string, string][] = [
  ["IN", "India"],
  ["US", "United States"],
  ["GB", "United Kingdom"],
  ["CA", "Canada"],
  ["AU", "Australia"],
  ["AE", "United Arab Emirates"],
  ["SA", "Saudi Arabia"],
  ["SG", "Singapore"],
  ["MY", "Malaysia"],
  ["ID", "Indonesia"],
  ["PH", "Philippines"],
  ["PK", "Pakistan"],
  ["BD", "Bangladesh"],
  ["NP", "Nepal"],
  ["LK", "Sri Lanka"],
  ["NG", "Nigeria"],
  ["KE", "Kenya"],
  ["ZA", "South Africa"],
  ["DE", "Germany"],
  ["FR", "France"],
  ["ES", "Spain"],
  ["IT", "Italy"],
  ["NL", "Netherlands"],
  ["BR", "Brazil"],
  ["MX", "Mexico"],
  ["JP", "Japan"],
];

export const VIDEO_LANGUAGES: [string, string][] = [
  ["en", "English"],
  ["hi", "Hindi"],
  ["bn", "Bengali"],
  ["ta", "Tamil"],
  ["te", "Telugu"],
  ["mr", "Marathi"],
  ["gu", "Gujarati"],
  ["kn", "Kannada"],
  ["ml", "Malayalam"],
  ["pa", "Punjabi"],
  ["ur", "Urdu"],
  ["es", "Spanish"],
  ["pt", "Portuguese"],
  ["fr", "French"],
  ["de", "German"],
  ["ar", "Arabic"],
  ["id", "Indonesian"],
];
