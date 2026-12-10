import { z } from "zod";
import { FORMATS, type FormatId } from "./platforms";

/* ------------------------------------------------------------------
   Studio request
------------------------------------------------------------------- */
export const FORMAT_IDS = Object.keys(FORMATS) as [FormatId, ...FormatId[]];

export const StudioRequestSchema = z.object({
  idea: z.string().trim().min(3, "Describe your idea in a few words.").max(2000),
  format: z.enum(FORMAT_IDS),
  duration: z.number().int().min(15).max(1200),
  language: z.string().max(40).default("English"),
  tone: z.string().max(40).default("Clear & friendly"),
  brand: z.string().trim().max(80).default(""),
  website: z.string().trim().max(120).default(""),
  location: z.string().trim().max(80).default(""),
  credibility: z.string().trim().max(600).default(""),
  notes: z.string().trim().max(8000).default(""),
  repurpose: z.array(z.enum(FORMAT_IDS)).max(6).default([]),
});
export type StudioRequest = z.infer<typeof StudioRequestSchema>;

/* ------------------------------------------------------------------
   Content pack: what the AI returns (structured output)
   Keep this schema free of min/max constraints: it is sent to the
   model as a JSON schema for structured outputs.
------------------------------------------------------------------- */
export const BEAT_RULES = ["question", "bluf", "credibility", "section", "faq", "recap"] as const;
export type BeatRule = (typeof BEAT_RULES)[number];

export const BeatSchema = z.object({
  rule: z.enum(BEAT_RULES),
  label: z.string().describe("Short label, e.g. 'The question' or 'Section: What does it cost?'"),
  say: z.string().describe("Exactly what the creator says out loud, numbers written as spoken"),
  onScreen: z.string().describe("On-screen text or B-roll cue, digits allowed"),
  chapterTitle: z.string().describe("For section beats: the spoken question, max 40 characters. Empty otherwise."),
});
export type Beat = z.infer<typeof BeatSchema>;

export const FACT_STATUS = ["from-your-notes", "well-established", "verify-before-recording"] as const;
export type FactStatus = (typeof FACT_STATUS)[number];

export const ContentPackSchema = z.object({
  strategy: z.object({
    primaryQuestion: z.string().describe("The one search question this video answers, as people type it"),
    searchIntent: z.string(),
    audience: z.string(),
    angle: z.string().describe("What makes this answer different or more useful than existing videos"),
    whyEvergreen: z.string(),
  }),
  relatedQuestions: z.array(z.string()),
  entities: z.array(z.string()),
  beats: z.array(BeatSchema),
  facts: z.array(
    z.object({
      claim: z.string(),
      spokenAs: z.string(),
      source: z.string(),
      status: z.enum(FACT_STATUS),
    }),
  ),
  titles: z.array(z.object({ text: z.string(), angle: z.string() })),
  descriptionOpening: z.string(),
  descriptionBody: z.string(),
  faq: z.array(z.object({ question: z.string(), answer: z.string() })),
  tags: z.array(z.string()),
  hashtags: z.array(z.string()),
  thumbnailText: z.array(z.string()),
  pinnedComment: z.string(),
  viralLevers: z.array(z.object({ lever: z.string(), how: z.string() })),
  repurpose: z.array(
    z.object({
      platform: z.string(),
      hook: z.string(),
      caption: z.string(),
      hashtags: z.array(z.string()),
    }),
  ),
  checklist: z.array(z.string()),
});
export type ContentPack = z.infer<typeof ContentPackSchema>;

/* ------------------------------------------------------------------
   Fix request (script checker + channel audit)
------------------------------------------------------------------- */
export const FIX_KINDS = [
  "script",
  "channelDescription",
  "channelKeywords",
  "videoTitle",
  "videoDescription",
  "videoTags",
  "bio",
  "displayName",
  "caption",
] as const;
export type FixKind = (typeof FIX_KINDS)[number];

export const FixRequestSchema = z.object({
  kind: z.enum(FIX_KINDS),
  platform: z.string().max(40).default("youtube"),
  problem: z.string().max(1500),
  current: z.string().max(12000).default(""),
  context: z
    .object({
      channelName: z.string().max(120).optional(),
      niche: z.string().max(400).optional(),
      brand: z.string().max(80).optional(),
      website: z.string().max(120).optional(),
      location: z.string().max(80).optional(),
      title: z.string().max(200).optional(),
      description: z.string().max(5000).optional(),
      targetQuestion: z.string().max(300).optional(),
      ruleSet: z.enum(["long", "reel"]).optional(),
      ruleNo: z.number().int().min(1).max(8).optional(),
      recentTitles: z.array(z.string().max(200)).max(25).optional(),
      limit: z.number().int().optional(),
    })
    .default({}),
});
export type FixRequest = z.infer<typeof FixRequestSchema>;

export const FixResultSchema = z.object({
  value: z.string().describe("The complete replacement text, ready to paste"),
  notes: z.array(z.string()).describe("2-4 short notes on what changed and why"),
});
export type FixResult = z.infer<typeof FixResultSchema>;

/* ------------------------------------------------------------------
   Streamed events from /api/generate (NDJSON)
------------------------------------------------------------------- */
export type GenerateEvent =
  | { type: "start"; mode: "ai" | "demo"; model?: string }
  | { type: "stage"; stage: GenerateStage }
  | { type: "progress"; chars: number }
  | { type: "result"; pack: ContentPack; mode: "ai" | "demo" }
  | { type: "error"; message: string };

export const GENERATE_STAGES = ["strategy", "script", "facts", "packaging", "metadata", "distribution"] as const;
export type GenerateStage = (typeof GENERATE_STAGES)[number];

/** JSON key that, once it appears in the stream, marks the start of a stage. */
export const STAGE_MARKERS: Record<GenerateStage, string> = {
  strategy: '"strategy"',
  script: '"beats"',
  facts: '"facts"',
  packaging: '"titles"',
  metadata: '"faq"',
  distribution: '"viralLevers"',
};
