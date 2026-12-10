import type { PlatformId } from "../platforms";
import type { RuleNo } from "../playbook";

export type SnapshotSource = "youtube-api" | "public-page" | "manual" | "sample";

export interface PostSnapshot {
  id: string;
  title: string;
  description: string;
  tags: string[];
  publishedAt?: string;
  durationSec?: number;
  /** true = has an uploaded caption track, false = none, null/undefined = unknown */
  hasCaptions?: boolean | null;
  views?: number;
  thumbnail?: string;
  url?: string;
  defaultLanguage?: string;
  categoryId?: string;
}

export interface ChannelSnapshot {
  platform: PlatformId;
  source: SnapshotSource;
  url: string;
  id?: string;
  handle?: string;
  name: string;
  description: string;
  avatar?: string;
  website?: string;
  keywords?: string;
  country?: string;
  defaultLanguage?: string;
  hasTrailer?: boolean | null;
  location?: string;
  stats?: { subscribers?: number; views?: number; posts?: number; followers?: number };
  posts: PostSnapshot[];
  fetchedAt: string;
  /** Notes from the fetcher (e.g. "Instagram hides profile data from servers") */
  notes?: string[];
}

export type Severity = "critical" | "high" | "medium" | "low";
export type Pillar = "AEO" | "GEO" | "Hygiene" | "Consistency";

export type FixField =
  | "channelDescription"
  | "channelKeywords"
  | "country"
  | "defaultLanguage"
  | "trailer"
  | "videoTitle"
  | "videoDescription"
  | "videoTags"
  | "captions"
  | "bio"
  | "displayName"
  | "website"
  | "location"
  | "caption"
  | "cadence";

export interface AuditIssue {
  /** Unique: `${ruleKey}` for profile issues, `${ruleKey}:${postId}` for posts */
  id: string;
  ruleKey: string;
  group: string;
  title: string;
  severity: Severity;
  pillar: Pillar;
  playbookRule?: RuleNo;
  why: string;
  howToFix: string;
  scope: "channel" | "post";
  postId?: string;
  field: FixField;
  current: string;
  /** ai = AI/template rewrite; select = pick a value; manual = steps to follow */
  fixType: "ai" | "select" | "manual";
  limit?: number;
}

export interface RuleSummary {
  ruleKey: string;
  group: string;
  severity: Severity;
  pillar: Pillar;
  /** Items this rule looked at (1 for profile rules, N posts for post rules) */
  checked: number;
}

export interface AuditResult {
  snapshot: ChannelSnapshot;
  issues: AuditIssue[];
  rules: RuleSummary[];
  passed: string[];
}

export const SEVERITY_POINTS: Record<Severity, number> = { critical: 25, high: 12, medium: 6, low: 3 };
export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];
export const PILLARS: Pillar[] = ["AEO", "GEO", "Hygiene", "Consistency"];
