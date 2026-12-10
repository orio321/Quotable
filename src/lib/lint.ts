/**
 * Script checker: scores a spoken script against the 8 AEO & GEO script
 * rules (see playbook.ts). Pure, deterministic heuristics, so it runs in
 * the browser on every keystroke and works without an AI key.
 */
import { REEL_RULES, ruleByNo, type Engine, type RuleNo } from "./playbook";
import type { RuleSet } from "./platforms";
import {
  bareDomain,
  contentWords,
  countOccurrences,
  hasNumber,
  numbersIn,
  queryOverlap,
  sentences,
  spokenDomain,
  spokenOnly,
  truncate,
  WB_END,
  WB_START,
  wordCount,
  wordsRegex,
  WORDS_PER_SECOND,
} from "./text";

export type CheckStatus = "pass" | "warn" | "fail" | "skip";

export interface RuleCheck {
  id: string;
  ruleNo?: RuleNo;
  name: string;
  engine?: Engine;
  status: CheckStatus;
  detail: string;
  evidence: string[];
  fixHint: string;
}

export interface LintInput {
  script: string;
  ruleSet: RuleSet;
  brand?: string;
  website?: string;
  targetQuestion?: string;
}

export interface LintReport {
  checks: RuleCheck[];
  score: number;
  aeo: number;
  geo: number;
  words: number;
  seconds: number;
  passed: number;
  applicable: number;
}

interface Sentence {
  text: string;
  words: number;
  start: number;
  isQ: boolean;
}

/*
 * Phrase lists cover English, Hinglish (Roman Hindi) and Hindi (Devanagari).
 * Regexes used with .test() have no "g" flag (a global regex keeps state
 * between calls); the ones used with .match() do.
 */
export const GREETING = new RegExp(
  `^(?:${[
    "hey", "hi", "hello", "what'?s up", "welcome", "yo", "good (?:morning|evening)",
    "namaste", "namaskar", "doston", "dosto", "kya haal", "kaise ho", "hello doston",
    "नमस्ते", "नमस्कार", "दोस्तों", "हेलो",
  ].join("|")})${WB_END}`,
  "iu",
);
export const FILLER = wordsRegex(
  [
    "in this video", "in today'?s video", "we will be", "we'?re going to", "i'?m going to (?:show|tell|explain|talk)",
    "let'?s dive", "let'?s get (?:started|into)", "stay tuned", "before we (?:start|begin|get)",
    "make sure (?:to|you) subscribe", "smash (?:that|the) like", "don'?t forget to",
    "is video mein", "iss video mein", "is video me", "aaj ki (?:is )?video mein", "aaj ke (?:is )?video mein",
    "aaj hum baat karenge", "aaj hum dekhenge", "(?:toh )?chaliye shuru karte hain", "video (?:ko )?end tak",
    "channel ko subscribe", "like aur subscribe",
    "इस वीडियो में", "आज की वीडियो में", "आज के वीडियो में", "चलिए शुरू करते हैं",
  ],
  "iu",
);
const CREDIBILITY = wordsRegex(
  [
    "full disclosure", "disclosure", "i'?ve", "i have", "we'?ve", "we have", "i'?m an?", "i am an?", "we'?re an?",
    "we are an?", "years? (?:of|in|as)", "i tested", "we tested", "i spent", "we spent", "we analy[sz]ed",
    "i analy[sz]ed", "i built", "we built", "we wrote", "i wrote", "certified", "licensed", "co-?founder", "founder",
    "worked with", "our clients", "my clients", "in my experience", "i run", "we run", "i used", "we used",
    "i tried", "we tried",
    "maine", "humne", "hamne", "mera experience", "hamara experience", "mere experience", "saal se", "saalon se",
    "khud test", "khud try",
    "मैंने", "हमने", "साल से", "सालों से", "मेरा अनुभव",
  ],
  "iu",
);
const LIST_ANNOUNCE = new RegExp(
  `${WB_START}(?:two|three|four|five|six|seven|eight|nine|ten|\\d+|do|teen|chaar|paanch|दो|तीन|चार|पांच|पाँच)\\s+(?:[\\p{L}\\p{M}]+\\s+)?(?:${[
    "things", "ways", "steps", "reasons", "mistakes", "tips", "options", "checks", "rules", "questions", "factors",
    "signs", "tools", "providers", "ideas", "types", "places", "methods", "parts", "stages", "points", "benefits",
    "problems", "differences", "features", "apps", "picks", "habits", "myths", "lessons", "platforms", "choices",
    "fees", "costs", "documents",
    "cheezein", "cheezen", "cheeze", "chizein", "baatein", "baaten", "tareeke", "tarike", "galtiyan", "galtiyaan",
    "kaaran",
    "चीज़ें", "चीजें", "बातें", "तरीके", "गलतियां", "गलतियाँ", "कदम", "स्टेप्स",
  ].join("|")})${WB_END}`,
  "iu",
);
const NUMBERED_LIST = new RegExp(`${WB_START}(?:one|first|ek|pehla|pehli|एक|पहला|पहली)\\s*[:,.]`, "iu");
const NUMBERED_LIST_2 = new RegExp(`${WB_START}(?:two|second|do|doosra|doosri|dusra|dusri|दो|दूसरा|दूसरी)\\s*[:,.]`, "iu");
export const VAGUE = wordsRegex(
  [
    "this rule", "that rule", "this law", "that law", "this amount", "that amount", "this company", "that company",
    "this thing", "that thing", "this tool", "that tool", "this app", "that app", "a lot of", "lots of", "tons of",
    "a bunch of", "many people", "some people", "some experts", "experts say", "studies show", "research shows",
    "a few", "several", "various", "a huge", "huge amount", "some time", "a while", "something like",
    "bahut saare log", "bahut sare log", "bahut log", "kuch log", "kaafi log", "ye rule", "yeh rule", "wo rule",
    "woh rule", "ye amount", "wo amount", "woh amount", "kuch experts", "thoda bahut",
    "बहुत सारे लोग", "कुछ लोग", "यह नियम", "वो रकम",
  ],
  "giu",
);
const SOURCE = wordsRegex(
  [
    "according to", "data from", "figures from", "sources?:", "per the", "cited by", "reported by", "published by",
    "report", "study", "survey", "census", "official", "regulator", "guidelines?", "help (?:center|centre)",
    "documentation", "policy", "act", "law", "court", "ministry", "department", "government", "bureau",
    "commission", "rbi", "sebi", "cdc", "fda", "irs", "ftc", "gst council", "who guidelines",
    "ke hisaab se", "ke hisab se", "ke mutabik", "ke anusaar", "ke anusar", "ki report", "report ke", "sarkari",
    "sarkar",
    "के हिसाब से", "के अनुसार", "के मुताबिक", "रिपोर्ट", "सरकार", "सरकारी",
  ],
  "iu",
);
const HYPE = wordsRegex(
  [
    "you won'?t believe", "shocking", "insane", "crazy", "gone wrong", "must watch", "breaking", "just announced",
    "this week only", "went viral", "mind[- ]?blowing", "secret they", "nobody tells you",
    "yakeen nahi (?:hoga|karoge|karenge)", "dimaag hila", "pagal kar", "होश उड़",
  ],
  "giu",
);

function splitScript(script: string): { spoken: string; sents: Sentence[]; total: number } {
  const spoken = spokenOnly(script);
  let acc = 0;
  const sents = sentences(spoken).map((text) => {
    const w = wordCount(text);
    const s: Sentence = { text, words: w, start: acc, isQ: /\?["”'»)]*$/.test(text) };
    acc += w;
    return s;
  });
  return { spoken, sents, total: acc };
}

function worse(a: CheckStatus, b: CheckStatus): CheckStatus {
  const rank: Record<CheckStatus, number> = { skip: -1, pass: 0, warn: 1, fail: 2 };
  return rank[a] >= rank[b] ? a : b;
}

function make(no: RuleNo, status: CheckStatus, detail: string, evidence: string[] = [], fixHint?: string): RuleCheck {
  const rule = ruleByNo(no);
  return {
    id: `rule-${no}`,
    ruleNo: no,
    name: rule.name,
    engine: rule.engine,
    status,
    detail,
    evidence,
    fixHint: fixHint ?? rule.summary,
  };
}

export function lintScript(input: LintInput): LintReport {
  const { spoken, sents, total } = splitScript(input.script);
  const reel = input.ruleSet === "reel";
  const brand = input.brand?.trim() ?? "";
  const website = input.website?.trim() ?? "";
  const target = input.targetQuestion?.trim() ?? "";
  const checks: RuleCheck[] = [];
  const secs = (w: number) => Math.max(1, Math.round(w / WORDS_PER_SECOND));

  if (total === 0) {
    const empty: RuleCheck[] = ([1, 2, 3, 4, 5, 6, 7, 8] as RuleNo[]).map((no) =>
      reel && !REEL_RULES.includes(no)
        ? make(no, "skip", "Not required for short-form.")
        : make(no, "fail", "Write or paste a script to check this rule."),
    );
    return { checks: empty, score: 0, aeo: 0, geo: 0, words: 0, seconds: 0, passed: 0, applicable: reel ? 4 : 8 };
  }

  /* ---------- Rule 1: the question ---------- */
  const first = sents[0];
  const firstQIdx = sents.findIndex((s) => s.isQ && s.start < 25);
  const firstQ = firstQIdx >= 0 ? sents[firstQIdx] : undefined;
  {
    let status: CheckStatus;
    let detail: string;
    if (first.isQ && first.words <= 15) {
      status = "pass";
      detail = `Opens with the question (${first.words} words, about ${secs(first.words)} s).`;
    } else if (first.isQ) {
      status = "warn";
      detail = `The opening question is ${first.words} words (about ${secs(first.words)} s). Cut it to 12 words or fewer so it lands in the first 5 seconds.`;
    } else if (firstQ) {
      status = "warn";
      detail = `The question comes after “${truncate(first.text, 70)}”. Make the question the very first line.`;
    } else {
      status = "fail";
      detail = "The first line isn't a question. Open with the exact search question, word for word.";
    }
    if (GREETING.test(first.text)) detail += " Drop the greeting: it pushes the question past 0:05.";
    if (target && firstQ) {
      const overlap = queryOverlap(target, firstQ.text);
      if (overlap < 0.6) {
        status = worse(status, "warn");
        detail += ` It matches only ${Math.round(overlap * 100)}% of your target query “${truncate(target, 60)}”. Say the query word for word.`;
      }
    }
    checks.push(make(1, status, detail, [first.text]));
  }

  /* ---------- Rule 2: BLUF answer ---------- */
  const afterQ = firstQIdx >= 0 ? firstQIdx : 0;
  const windowSents = sents.filter((s, i) => i > afterQ && s.start < 55 && i <= afterQ + 3);
  let blufIdx = -1;
  {
    const openingFiller = sents.filter((s) => s.start < 60 && FILLER.test(s.text));
    const answer = windowSents.find((s) => s.words >= 6 && !s.isQ && !FILLER.test(s.text) && hasNumber(s.text));
    const answerNoNumber = windowSents.find((s) => s.words >= 6 && !s.isQ && !FILLER.test(s.text));
    let status: CheckStatus;
    let detail: string;
    const evidence: string[] = [];
    if (answer) {
      blufIdx = sents.indexOf(answer);
      status = openingFiller.length ? "warn" : "pass";
      detail = openingFiller.length
        ? `Answer found, but the opening still has filler: “${truncate(openingFiller[0].text, 60)}”. Cut it.`
        : `Complete answer with a number at about ${secs(answer.start)} s.`;
      evidence.push(answer.text);
    } else if (openingFiller.length) {
      status = "fail";
      detail = `Filler where the answer should be: “${truncate(openingFiller[0].text, 70)}”. Replace it with “Short answer: …” and the number.`;
      evidence.push(openingFiller[0].text);
    } else if (answerNoNumber) {
      blufIdx = sents.indexOf(answerNoNumber);
      status = "warn";
      detail = "There's an answer sentence, but no number in it. Put the key figure (price, time, count) in the answer.";
      evidence.push(answerNoNumber.text);
    } else {
      status = "fail";
      detail = "No complete answer in the first 20 seconds. Add one sentence that starts “Short answer:” with the number in it.";
    }
    checks.push(make(2, status, detail, evidence));
  }

  /* ---------- Rule 3: credibility ---------- */
  if (reel) {
    checks.push(make(3, "skip", "Not required for short-form."));
  } else {
    const limit = Math.max(45, total * 0.4);
    const early = sents.find((s, i) => i > 0 && s.start < limit && CREDIBILITY.test(s.text));
    const late = early ? undefined : sents.find((s, i) => i > 0 && CREDIBILITY.test(s.text));
    if (early) checks.push(make(3, "pass", "Says who is answering, early on.", [early.text]));
    else if (late)
      checks.push(make(3, "warn", "There's a credibility line, but it comes late. Move it right after the answer.", [late.text]));
    else
      checks.push(
        make(3, "fail", "Nothing says who you are or why to trust you. Add one sentence after the answer (“I've tested…”, “Full disclosure: …”)."),
      );
  }

  /* ---------- Rule 4: sections as questions ---------- */
  if (reel) {
    checks.push(make(4, "skip", "Not required for short-form."));
  } else {
    const endWord = total * 0.72;
    const sectionQs = sents.filter((s, i) => s.isQ && i > Math.max(blufIdx, afterQ) && s.start < endWord);
    const announced = LIST_ANNOUNCE.test(spoken);
    const numbered = NUMBERED_LIST.test(spoken) && NUMBERED_LIST_2.test(spoken);
    let status: CheckStatus = sectionQs.length >= 2 ? "pass" : sectionQs.length === 1 ? "warn" : "fail";
    let detail =
      sectionQs.length >= 2
        ? `${sectionQs.length} sections open with a spoken question. These become your chapters.`
        : sectionQs.length === 1
          ? "Only one section opens with a question. Start every section with the question it answers."
          : "No section opens with a question. Turn each section's first line into the question it answers.";
    if (numbered && !announced) {
      status = worse(status, "warn");
      detail += " You number a list but never announce it. Say the count first (“Three things.”).";
    }
    checks.push(make(4, status, detail, sectionQs.map((s) => s.text).slice(0, 5)));
  }

  /* ---------- Rule 5: real names and exact numbers ---------- */
  {
    const nums = numbersIn(spoken);
    const vague = Array.from(new Set((spoken.match(VAGUE) ?? []).map((v) => v.toLowerCase())));
    const need = reel ? 1 : 3;
    let status: CheckStatus;
    let detail: string;
    if (nums.length >= need && vague.length === 0) {
      status = "pass";
      detail = `${nums.length} exact figure${nums.length === 1 ? "" : "s"}, no vague stand-ins.`;
    } else if (nums.length >= 1) {
      status = "warn";
      detail = `${nums.length} figure${nums.length === 1 ? "" : "s"} found.`;
      if (nums.length < need) detail += ` Add ${need - nums.length} more exact number${need - nums.length === 1 ? "" : "s"} (price, time, count, date).`;
      if (vague.length) detail += ` Vague words: “${vague.slice(0, 4).join("”, “")}”. Swap each for the real name or number.`;
    } else {
      status = "fail";
      detail = "No exact numbers. Name the real thing and say the exact figure. Never “this rule” or “that amount”.";
      if (vague.length) detail += ` Vague words found: “${vague.slice(0, 4).join("”, “")}”.`;
    }
    checks.push(make(5, status, detail, vague.slice(0, 6)));
  }

  /* ---------- Rule 6: sources, spoken ---------- */
  if (reel) {
    checks.push(make(6, "skip", "Not required for short-form."));
  } else {
    const sourced = sents.find((s) => SOURCE.test(s.text));
    checks.push(
      sourced
        ? make(6, "pass", "At least one fact says where it comes from.", [sourced.text])
        : make(6, "fail", "No spoken source. Say where one fact comes from: “According to…”, the law, the official page."),
    );
  }

  /* ---------- Rule 7: rapid FAQ ---------- */
  if (reel) {
    checks.push(make(7, "skip", "Not required for short-form."));
  } else {
    const tailStart = total * 0.5;
    const pairs: string[] = [];
    sents.forEach((s, i) => {
      const next = sents[i + 1];
      if (s.isQ && s.start >= tailStart && next && !next.isQ && next.words <= 22) pairs.push(`${s.text} ${next.text}`);
    });
    checks.push(
      pairs.length >= 2
        ? make(7, "pass", `${pairs.length} quick question-and-answer pairs near the end.`, pairs.slice(0, 3))
        : pairs.length === 1
          ? make(7, "warn", "Only one quick Q&A near the end. Add one or two more real questions, each answered in one sentence.", pairs)
          : make(7, "fail", "No rapid FAQ. Before the recap, add two or three questions people type, each answered in one sentence."),
    );
  }

  /* ---------- Rule 8: recap and brand ---------- */
  {
    if (!brand) {
      checks.push(make(8, "warn", "Add your brand name in the settings so the checker can confirm you say it at the end."));
    } else {
      const tail = sents
        .filter((s, i) => s.start >= total * 0.72 || i >= sents.length - 2)
        .map((s) => s.text)
        .join(" ");
      const mentions = countOccurrences(spoken, brand);
      const atEnd = countOccurrences(tail, brand) > 0;
      const domain = website ? spokenDomain(website) : "";
      const host = website ? bareDomain(website) : "";
      const tailLower = tail.toLowerCase();
      const domainSaid = !website || (domain && tailLower.includes(domain)) || (host && tailLower.includes(host));
      const needMentions = reel ? 1 : 2;
      let status: CheckStatus;
      const notes: string[] = [];
      if (!atEnd) {
        status = "fail";
        notes.push(`“${brand}” isn't said in the closing lines.`);
      } else {
        status = "pass";
        if (!domainSaid) {
          status = "warn";
          notes.push(`Say the website out loud: “${domain}”.`);
        }
        if (mentions < needMentions) {
          status = "warn";
          notes.push(`The brand is said ${mentions} time${mentions === 1 ? "" : "s"}. Say it at least ${needMentions} times.`);
        }
      }
      const detail =
        status === "pass"
          ? `Ends with the brand (${mentions} mention${mentions === 1 ? "" : "s"})${website ? " and the spoken website" : ""}.`
          : `${notes.join(" ")} End with a one-line recap, then the brand${website ? ` and “${domain}”` : ""}.`;
      checks.push(make(8, status, detail, tail ? [truncate(tail, 220)] : []));
    }
  }

  /* ---------- Global rules ---------- */
  {
    // Keyword stuffing: the most repeated two/three-word phrase.
    const tokens = contentWords(spoken);
    const counts = new Map<string, number>();
    for (let i = 0; i < tokens.length - 1; i++) {
      const bi = `${tokens[i]} ${tokens[i + 1]}`;
      counts.set(bi, (counts.get(bi) ?? 0) + 1);
    }
    let top = { phrase: "", count: 0 };
    counts.forEach((count, phrase) => {
      if (count > top.count) top = { phrase, count };
    });
    const threshold = Math.max(4, Math.ceil(total / 50));
    checks.push({
      id: "global-stuffing",
      name: "No keyword stuffing",
      status: top.count > threshold ? "warn" : "pass",
      detail:
        top.count > threshold
          ? `“${top.phrase}” is repeated ${top.count} times. Say the query in the question, the answer and the recap, and use natural variations elsewhere.`
          : "No phrase is repeated unnaturally.",
      evidence: top.count > threshold ? [top.phrase] : [],
      fixHint: "Say the phrase where it counts, not fifteen times.",
    });

    const hype = Array.from(new Set((spoken.match(HYPE) ?? []).map((h) => h.toLowerCase())));
    checks.push({
      id: "global-evergreen",
      name: "Evergreen over viral",
      status: hype.length ? "warn" : "pass",
      detail: hype.length
        ? `Hype phrases date the video and read as clickbait: “${hype.slice(0, 3).join("”, “")}”. State the fact instead.`
        : "No hype phrases. The script will age well.",
      evidence: hype,
      fixHint: "Answer a question people keep asking. Skip hype.",
    });

    const openingQs = sents.filter((s) => s.isQ && s.start < 30);
    checks.push({
      id: "global-one-query",
      name: "One video answers one query",
      status: openingQs.length > 1 ? "warn" : "pass",
      detail:
        openingQs.length > 1
          ? `The opening asks ${openingQs.length} questions. Lead with one query and answer it. Save the rest for other videos.`
          : "The opening targets a single query.",
      evidence: openingQs.length > 1 ? openingQs.map((s) => s.text) : [],
      fixHint: "One question per video.",
    });
  }

  /* ---------- Score ---------- */
  const value = (s: CheckStatus) => (s === "pass" ? 1 : s === "warn" ? 0.5 : 0);
  const ruleChecks = checks.filter((c) => c.ruleNo && c.status !== "skip");
  const avg = (list: RuleCheck[]) => (list.length ? list.reduce((a, c) => a + value(c.status), 0) / list.length : 0);
  const globalPenalty = checks.filter((c) => !c.ruleNo && c.status === "warn").length * 5;
  const score = Math.max(0, Math.round(avg(ruleChecks) * 100 - globalPenalty));
  const aeo = Math.round(avg(ruleChecks.filter((c) => c.engine === "AEO")) * 100);
  const geo = Math.round(avg(ruleChecks.filter((c) => c.engine === "GEO")) * 100);

  return {
    checks,
    score,
    aeo,
    geo,
    words: total,
    seconds: Math.round(total / WORDS_PER_SECOND),
    passed: ruleChecks.filter((c) => c.status === "pass").length,
    applicable: ruleChecks.length,
  };
}

export function statusLabel(status: CheckStatus): string {
  return { pass: "Pass", warn: "Improve", fail: "Missing", skip: "Not needed" }[status];
}
