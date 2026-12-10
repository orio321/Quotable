/**
 * Platforms and video formats Quotable writes for.
 * Limits are the platform limits creators hit most often.
 */

export type PlatformId = "youtube" | "instagram" | "tiktok" | "facebook" | "x" | "linkedin";

export interface PlatformInfo {
  id: PlatformId;
  label: string;
  hosts: string[];
  /** What the profile text is called on this platform */
  bioLabel: string;
  /** Max characters of the profile text */
  bioLimit: number;
  /** What one piece of content is called */
  postLabel: string;
  captionLimit: number;
  hashtagAdvice: string;
}

export const PLATFORMS: Record<PlatformId, PlatformInfo> = {
  youtube: {
    id: "youtube",
    label: "YouTube",
    hosts: ["youtube.com", "youtu.be", "m.youtube.com"],
    bioLabel: "Channel description",
    bioLimit: 1000,
    postLabel: "video",
    captionLimit: 5000,
    hashtagAdvice: "3 to 5 hashtags. The first 3 show above the title. Over 60 and YouTube ignores all of them.",
  },
  instagram: {
    id: "instagram",
    label: "Instagram",
    hosts: ["instagram.com"],
    bioLabel: "Bio",
    bioLimit: 150,
    postLabel: "post",
    captionLimit: 2200,
    hashtagAdvice: "3 to 5 specific hashtags. Instagram allows 30, but a few relevant ones work better.",
  },
  tiktok: {
    id: "tiktok",
    label: "TikTok",
    hosts: ["tiktok.com"],
    bioLabel: "Bio",
    bioLimit: 80,
    postLabel: "video",
    captionLimit: 4000,
    hashtagAdvice: "3 to 5 hashtags: one broad, the rest specific to the question.",
  },
  facebook: {
    id: "facebook",
    label: "Facebook",
    hosts: ["facebook.com", "fb.com", "fb.watch", "m.facebook.com"],
    bioLabel: "Intro",
    bioLimit: 101,
    postLabel: "post",
    captionLimit: 63206,
    hashtagAdvice: "1 to 3 hashtags at most.",
  },
  x: {
    id: "x",
    label: "X (Twitter)",
    hosts: ["x.com", "twitter.com", "mobile.twitter.com"],
    bioLabel: "Bio",
    bioLimit: 160,
    postLabel: "post",
    captionLimit: 280,
    hashtagAdvice: "1 to 2 hashtags. More reads as spam.",
  },
  linkedin: {
    id: "linkedin",
    label: "LinkedIn",
    hosts: ["linkedin.com"],
    bioLabel: "Headline & About",
    bioLimit: 220,
    postLabel: "post",
    captionLimit: 3000,
    hashtagAdvice: "3 hashtags at the end of the post.",
  },
};

export type FormatId =
  | "youtube-video"
  | "youtube-short"
  | "instagram-reel"
  | "tiktok"
  | "facebook-video"
  | "x-video"
  | "linkedin-video";

/** "long" uses all 8 script rules; "reel" keeps rules 1, 2, 5 and 8 only. */
export type RuleSet = "long" | "reel";

export interface FormatInfo {
  id: FormatId;
  label: string;
  short: string;
  platform: PlatformId;
  ruleSet: RuleSet;
  durations: number[];
  defaultDuration: number;
  /** Does the platform have a separate title field? */
  hasTitle: boolean;
  titleLimit: number;
  /** YouTube-style keyword tags */
  hasTags: boolean;
  /** Supports timestamp chapters in the description */
  hasChapters: boolean;
  /** What the text under the video is called */
  textLabel: string;
}

export const FORMATS: Record<FormatId, FormatInfo> = {
  "youtube-video": {
    id: "youtube-video",
    label: "YouTube video",
    short: "YouTube",
    platform: "youtube",
    ruleSet: "long",
    durations: [90, 180, 300, 480, 600],
    defaultDuration: 90,
    hasTitle: true,
    titleLimit: 100,
    hasTags: true,
    hasChapters: true,
    textLabel: "Description",
  },
  "youtube-short": {
    id: "youtube-short",
    label: "YouTube Short",
    short: "Shorts",
    platform: "youtube",
    ruleSet: "reel",
    durations: [30, 45, 60],
    defaultDuration: 45,
    hasTitle: true,
    titleLimit: 100,
    hasTags: true,
    hasChapters: false,
    textLabel: "Description",
  },
  "instagram-reel": {
    id: "instagram-reel",
    label: "Instagram Reel",
    short: "Reels",
    platform: "instagram",
    ruleSet: "reel",
    durations: [30, 45, 60],
    defaultDuration: 45,
    hasTitle: false,
    titleLimit: 0,
    hasTags: false,
    hasChapters: false,
    textLabel: "Caption",
  },
  tiktok: {
    id: "tiktok",
    label: "TikTok",
    short: "TikTok",
    platform: "tiktok",
    ruleSet: "reel",
    durations: [30, 45, 60],
    defaultDuration: 45,
    hasTitle: false,
    titleLimit: 0,
    hasTags: false,
    hasChapters: false,
    textLabel: "Caption",
  },
  "facebook-video": {
    id: "facebook-video",
    label: "Facebook video",
    short: "Facebook",
    platform: "facebook",
    ruleSet: "long",
    durations: [60, 90, 180, 300],
    defaultDuration: 90,
    hasTitle: true,
    titleLimit: 255,
    hasTags: true,
    hasChapters: false,
    textLabel: "Post text",
  },
  "x-video": {
    id: "x-video",
    label: "X video post",
    short: "X",
    platform: "x",
    ruleSet: "long",
    durations: [60, 90, 140],
    defaultDuration: 90,
    hasTitle: false,
    titleLimit: 0,
    hasTags: false,
    hasChapters: false,
    textLabel: "Post text",
  },
  "linkedin-video": {
    id: "linkedin-video",
    label: "LinkedIn video",
    short: "LinkedIn",
    platform: "linkedin",
    ruleSet: "long",
    durations: [60, 90, 180, 300],
    defaultDuration: 90,
    hasTitle: true,
    titleLimit: 200,
    hasTags: false,
    hasChapters: false,
    textLabel: "Post text",
  },
};

export const FORMAT_LIST: FormatInfo[] = Object.values(FORMATS);

export const LANGUAGES = [
  "English",
  "Hinglish",
  "Hindi",
  "Spanish",
  "Portuguese",
  "French",
  "German",
  "Indonesian",
  "Arabic",
  "Bengali",
  "Tamil",
  "Marathi",
] as const;

export const TONES = ["Clear & friendly", "Expert & direct", "Energetic", "Calm explainer", "Story-led"] as const;

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s ? `${m}m ${s}s` : `${m} min`;
}
