/**
 * The AEO & GEO Script Rules.
 *
 * Every script Quotable writes, checks or fixes follows these
 * eight rules, in this order. Short-form (Reels, Shorts, TikTok) keeps
 * rules 1, 2, 5 and 8 only.
 *
 * Edit this file to change the playbook: the generator prompt, the script
 * checker and the channel audit all read from it.
 */

export type RuleNo = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Engine = "AEO" | "GEO";

export interface ScriptRule {
  no: RuleNo;
  key: "question" | "bluf" | "credibility" | "sections" | "specifics" | "sources" | "faq" | "recap";
  name: string;
  timing?: string;
  engine: Engine;
  /** Part of the short-form (reel) rule set */
  reel: boolean;
  summary: string;
  why: string;
  doThis: string[];
  avoid: string[];
  example: string;
}

export const SCRIPT_RULES: ScriptRule[] = [
  {
    no: 1,
    key: "question",
    name: "The question",
    timing: "0–5 s",
    engine: "AEO",
    reel: true,
    summary: "Say the exact search question out loud in the first line, word for word.",
    why: "The transcript is what gets indexed. A spoken question that matches what people type does more than the title.",
    doThis: ["Open with the question exactly as people type it", "Keep it to one sentence, about 12 words or fewer"],
    avoid: ["Greetings before the question", "A paraphrase of the query instead of the query itself"],
    example: "How do you add chapters to a YouTube video?",
  },
  {
    no: 2,
    key: "bluf",
    name: "The BLUF answer",
    timing: "5–20 s",
    engine: "AEO",
    reel: true,
    summary: "Bottom Line Up Front: one full sentence that answers the question completely, with the number in it.",
    why: "Answer engines lift the first complete answer they find. If the answer comes late, someone else's answer gets quoted.",
    doThis: ["Start with “Short answer:”", "Put the key number or name in that sentence"],
    avoid: ["“In this video we will…”", "Teasing the answer for later"],
    example:
      "Short answer: add three or more timestamps to the description, start the first one at zero, and keep every chapter at least ten seconds long.",
  },
  {
    no: 3,
    key: "credibility",
    name: "The credibility line",
    engine: "GEO",
    reel: false,
    summary: "One sentence on who is answering and why to trust them.",
    why: "This is the Experience and Expertise part of E-E-A-T, spoken. AI engines prefer answers from a named, qualified source.",
    doThis: ["Say what you did, tested or built", "Disclose any bias openly"],
    avoid: ["Vague claims like “I'm an expert”", "Credentials you can't back up"],
    example: "I've set up chapters on [number] videos on this channel, so this is what actually works.",
  },
  {
    no: 4,
    key: "sections",
    name: "Sections as questions, lists announced",
    engine: "AEO",
    reel: false,
    summary:
      "Every section starts with a spoken question, then a one or two sentence answer, then the explanation. Lists are announced first, then numbered. Comparisons are said as “A vs B”.",
    why: "Each spoken question becomes a chapter and a separate answer an engine can quote on its own.",
    doThis: ["Open each section with a question", "Announce lists: “Three things. One: …”", "Say comparisons as “A vs B”"],
    avoid: ["Sections that start with a story", "Unannounced lists"],
    example: "So what breaks chapters? Three things. One: the first timestamp isn't zero…",
  },
  {
    no: 5,
    key: "specifics",
    name: "Real names and exact numbers",
    engine: "GEO",
    reel: true,
    summary:
      "Name the actual thing every time: the law, the company, the city, the amount, the timeframe. Never “this rule” or “that amount”. Every number is exact and comes from your source.",
    why: "Generative engines build answers from specific entities and figures. Vague words give them nothing to cite.",
    doThis: ["Use proper names", "Use exact figures and timeframes", "Take numbers from your notes or blog"],
    avoid: ["“this rule”, “that amount”, “a lot of”", "Rounded or guessed numbers"],
    example: "Name it exactly: YouTube Studio, the description box, ten seconds, three timestamps.",
  },
  {
    no: 6,
    key: "sources",
    name: "Sources, spoken",
    engine: "GEO",
    reel: false,
    summary: "Say where at least one fact comes from.",
    why: "Cited facts are what AI engines pull. Unsourced claims get skipped.",
    doThis: ["“According to …”", "Name the law, report, regulator or official page"],
    avoid: ["“Studies show…” with no study named"],
    example: "According to YouTube's own Help Center, chapters need at least three timestamps.",
  },
  {
    no: 7,
    key: "faq",
    name: "Rapid FAQ",
    engine: "AEO",
    reel: false,
    summary: "Two or three real questions people type, each answered in one sentence.",
    why: "This is the video version of an FAQ block. Each pair can be pulled as a standalone answer.",
    doThis: ["Use questions people actually search", "Answer each in one sentence"],
    avoid: ["Long answers", "Made-up questions nobody asks"],
    example: "Can YouTube make chapters for you? Yes, turn on automatic chapters in YouTube Studio.",
  },
  {
    no: 8,
    key: "recap",
    name: "Recap and brand",
    engine: "GEO",
    reel: true,
    summary: "One line summary of the answer, then say your brand and your website out loud.",
    why: "Repeated brand mentions are what get you named inside AI answers.",
    doThis: ["One-line recap", "Say the brand name", "Say the domain the way it sounds: “yourbrand dot com”"],
    avoid: ["Ending on “like and subscribe” only", "A brand that's only shown on screen"],
    example: "That's YouTube chapters: three timestamps, start at zero, ten seconds each. I'm [Your Brand], and the checklist is at yourbrand dot com.",
  },
];

export const REEL_RULES: RuleNo[] = [1, 2, 5, 8];

export interface GlobalRule {
  key: "one-query" | "no-stuffing" | "evergreen" | "reels";
  name: string;
  detail: string;
}

export const GLOBAL_RULES: GlobalRule[] = [
  {
    key: "one-query",
    name: "One video answers one query",
    detail: "Pick one search question and answer it completely. Two questions means two videos.",
  },
  {
    key: "evergreen",
    name: "Evergreen over viral",
    detail: "A video that answers a question people keep asking gets found for years. Hype fades in days.",
  },
  {
    key: "no-stuffing",
    name: "No keyword stuffing",
    detail: "Saying the phrase fifteen times hurts more than it helps. Say the exact query in the question, once more in the answer, and in the recap.",
  },
  {
    key: "reels",
    name: "Reels keep four rules",
    detail: "For Reels, Shorts and TikTok keep rules 1, 2, 5 and 8 only: question, answer, one real number, brand.",
  },
];

export function ruleByNo(no: number): ScriptRule {
  const rule = SCRIPT_RULES.find((r) => r.no === no);
  if (!rule) throw new Error(`Unknown rule ${no}`);
  return rule;
}

/** Plain-text version of the playbook, used inside AI prompts. */
export function playbookAsText(): string {
  const rules = SCRIPT_RULES.map(
    (r) =>
      `${r.no}. ${r.name}${r.timing ? ` (${r.timing})` : ""}: ${r.summary} Why: ${r.why}`,
  ).join("\n");
  const globals = GLOBAL_RULES.map((g) => `- ${g.name}: ${g.detail}`).join("\n");
  return `${rules}\n\nApplies to every script:\n${globals}`;
}
