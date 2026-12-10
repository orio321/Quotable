/**
 * Channel / profile audit rules. Pure functions: they run on the server
 * after a fetch and again in the browser every time a fix is saved, so
 * the score updates live.
 */
import { PLATFORMS } from "../platforms";
import { contentWords, countOccurrences, hashtagsIn, hasNumber, hasUrl, truncate, wordCount } from "../text";
import {
  SEVERITY_POINTS,
  type AuditIssue,
  type AuditResult,
  type ChannelSnapshot,
  type Pillar,
  type PostSnapshot,
  type RuleSummary,
  type Severity,
} from "./types";

const QUERY_SHAPED =
  /\?|^(how|what|why|which|when|where|who|is|are|can|should|does|do|will)\b|\bhow to\b|\b(best|top \d+|vs\.?|versus|review|guide|tutorial|explained|cost|price|tips|mistakes|step[- ]by[- ]step|for beginners|checklist|comparison|in \d{4})\b/i;
const HYPE = /\b(you won'?t believe|shocking|insane|crazy|gone wrong|must watch|mind[- ]?blowing|unbelievable)\b|!!|\?\?/i;
const PROMO =
  /\b(subscribe|follow (me|us)|instagram|facebook|twitter|telegram|whatsapp|discord|patreon|merch|sponsor|use code|affiliate|link in|join (my|our)|business enquir|for collab|download (the|my) app|check out my)\b/i;
const TIMESTAMP = /(^|\n)\s*\(?\d{1,2}:\d{2}(:\d{2})?\)?\s/;
const SOURCE_WORDS = /\b(source|according to|data from|official|report|study|survey|act|law|help (center|centre)|documentation)\b/i;

const HASHTAG_MAX: Record<string, number> = { youtube: 15, instagram: 10, tiktok: 8, facebook: 5, x: 3, linkedin: 5 };

function capsWords(text: string): number {
  return (text.match(/\b[A-Z]{3,}\b/g) ?? []).filter((w) => !/^(USA|UK|AI|SEO|AEO|GEO|EMI|GST|UPI|SIP|IPO|NRI|PDF|API|DIY|FAQ|CEO|USD|INR|EUR)$/.test(w)).length;
}

function openingText(desc: string): string {
  const lines = desc
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(" ");
  return lines.replace(/https?:\/\/\S+/g, " ").replace(/(^|\s)#[\p{L}\p{M}\p{N}_]+/gu, " ").trim();
}

export function isShortForm(p: PostSnapshot): boolean {
  return (p.durationSec !== undefined && p.durationSec <= 60) || /#shorts\b/i.test(`${p.title} ${p.description}`);
}

function postLabel(p: PostSnapshot): string {
  return p.title ? `“${truncate(p.title, 60)}”` : `“${truncate(p.description.split("\n")[0] || "Untitled post", 60)}”`;
}

class Collector {
  issues: AuditIssue[] = [];
  rules = new Map<string, RuleSummary>();
  passed: string[] = [];

  rule(ruleKey: string, group: string, severity: Severity, pillar: Pillar, checked = 1) {
    const prev = this.rules.get(ruleKey);
    this.rules.set(ruleKey, { ruleKey, group, severity, pillar, checked: (prev?.checked ?? 0) + checked });
  }

  add(issue: AuditIssue) {
    this.issues.push(issue);
  }
}

/* ------------------------------------------------------------------ */

function auditYouTube(s: ChannelSnapshot, c: Collector) {
  const name = s.name.trim();
  const desc = s.description.trim();

  // Channel description
  c.rule("channel-description", "Channel description", desc.length < 1 ? "critical" : "high", "GEO");
  if (desc.length < 200) {
    c.add({
      id: "channel-description",
      ruleKey: "channel-description",
      group: "Channel description",
      title: desc ? `Channel description is only ${desc.length} characters` : "Channel has no description",
      severity: desc.length < 1 ? "critical" : "high",
      pillar: "GEO",
      why: "AI engines and Google describe your channel from this text. If it doesn't say who you are, the one topic you answer and for whom, they can't recommend you as the source.",
      howToFix: "Open with one sentence: who you are + the topic you answer + for whom (+ where). Then list the questions you answer, your upload day, brand and website.",
      scope: "channel",
      field: "channelDescription",
      current: desc,
      fixType: "ai",
      limit: 1000,
    });
  } else c.passed.push("Channel description is detailed");

  // Brand + website in description
  c.rule("channel-website", "Brand & website", "medium", "GEO");
  if (desc.length >= 1 && !hasUrl(desc) && !s.website) {
    c.add({
      id: "channel-website",
      ruleKey: "channel-website",
      group: "Brand & website",
      title: "No website in the channel description",
      severity: "medium",
      pillar: "GEO",
      playbookRule: 8,
      why: "Engines connect your YouTube channel to your site and other profiles through the link. That connection is what gets your brand named inside AI answers.",
      howToFix: "Add your website (and one line saying what's there) to the channel description.",
      scope: "channel",
      field: "channelDescription",
      current: desc,
      fixType: "ai",
      limit: 1000,
    });
  } else if (desc) c.passed.push("Website linked from the channel");

  // Keywords
  c.rule("channel-keywords", "Channel keywords", "medium", "AEO");
  if (!s.keywords?.trim()) {
    c.add({
      id: "channel-keywords",
      ruleKey: "channel-keywords",
      group: "Channel keywords",
      title: "Channel keywords are empty",
      severity: "medium",
      pillar: "AEO",
      why: "Channel keywords tell YouTube which questions your channel is an authority on, so your videos surface together for related searches.",
      howToFix: "Add 8 to 15 keywords as people search them: your topic, topic + city, your brand, your main questions.",
      scope: "channel",
      field: "channelKeywords",
      current: s.keywords ?? "",
      fixType: "ai",
      limit: 500,
    });
  } else c.passed.push("Channel keywords set");

  // Country
  c.rule("channel-country", "Country", "medium", "GEO");
  if (!s.country?.trim()) {
    c.add({
      id: "channel-country",
      ruleKey: "channel-country",
      group: "Country",
      title: "Channel country isn't set",
      severity: "medium",
      pillar: "GEO",
      why: "Location is a ranking signal for local searches (“… in India”, “… near me”). Without it, local answers go to channels that did set it.",
      howToFix: "Set the country where most of your audience is.",
      scope: "channel",
      field: "country",
      current: "",
      fixType: "select",
    });
  } else c.passed.push(`Country set (${s.country})`);

  // Language
  c.rule("channel-language", "Default language", "low", "AEO");
  if (!s.defaultLanguage?.trim()) {
    c.add({
      id: "channel-language",
      ruleKey: "channel-language",
      group: "Default language",
      title: "Default video language isn't set",
      severity: "low",
      pillar: "AEO",
      why: "The language setting helps YouTube pick the right caption track and match your videos to searches in that language.",
      howToFix: "Set the language you speak in your videos.",
      scope: "channel",
      field: "defaultLanguage",
      current: "",
      fixType: "select",
    });
  } else c.passed.push("Default language set");

  // Trailer
  if (s.hasTrailer === false) {
    c.rule("channel-trailer", "Channel trailer", "low", "Consistency");
    c.add({
      id: "channel-trailer",
      ruleKey: "channel-trailer",
      group: "Channel trailer",
      title: "No trailer for new visitors",
      severity: "low",
      pillar: "Consistency",
      why: "A 60-second trailer that answers “what will I learn here?” turns a visitor from search into a subscriber.",
      howToFix:
        "Record a short trailer that follows the rules: the question your channel answers, the short answer (what you post and when), who you are, then your brand. In YouTube Studio go to Customization → Layout → Channel trailer.",
      scope: "channel",
      field: "trailer",
      current: "",
      fixType: "manual",
    });
  }

  auditCadence(s, c);

  // Videos
  const posts = s.posts;
  if (!posts.length) return;
  const long = posts.filter((p) => !isShortForm(p));

  c.rule("video-captions", "Captions / transcript", "critical", "AEO", posts.filter((p) => p.hasCaptions !== null && p.hasCaptions !== undefined).length);
  c.rule("video-title-query", "Titles shaped like a search", "high", "AEO", posts.length);
  c.rule("video-title-length", "Title length", "low", "Hygiene", posts.length);
  c.rule("video-title-hype", "Evergreen titles", "low", "Hygiene", posts.length);
  c.rule("video-description", "Answer-first descriptions", "high", "AEO", posts.length);
  c.rule("video-chapters", "Chapters", "medium", "AEO", long.filter((p) => (p.durationSec ?? 0) >= 180).length);
  c.rule("video-faq", "FAQ in description", "low", "AEO", long.length);
  c.rule("video-source", "Sources in description", "low", "GEO", long.length);
  c.rule("video-brand", "Brand in description", "low", "GEO", posts.length);
  c.rule("video-tags", "Tags", "medium", "Hygiene", posts.length);
  c.rule("video-hashtags", "Hashtag count", "medium", "Hygiene", posts.length);

  for (const p of posts) {
    const label = postLabel(p);
    const short = isShortForm(p);
    const d = p.description.trim();

    if (p.hasCaptions === false) {
      c.add({
        id: `video-captions:${p.id}`,
        ruleKey: "video-captions",
        group: "Captions / transcript",
        title: `No caption file on ${label}`,
        severity: "critical",
        pillar: "AEO",
        playbookRule: 1,
        why: "The transcript is what gets indexed. Auto-captions mishear names and numbers, so the spoken question, answer and figures you said may never reach Google or AI engines.",
        howToFix:
          "Paste your script into the Script Checker and export it, or download YouTube's auto-captions. Correct every name and number, then upload the file in YouTube Studio → Subtitles → Add language → Upload file (or “Paste transcript” to auto-sync).",
        scope: "post",
        postId: p.id,
        field: "captions",
        current: "",
        fixType: "manual",
      });
    }

    if (!QUERY_SHAPED.test(p.title)) {
      c.add({
        id: `video-title-query:${p.id}`,
        ruleKey: "video-title-query",
        group: "Titles shaped like a search",
        title: `Title isn't a search query: ${label}`,
        severity: "high",
        pillar: "AEO",
        playbookRule: 1,
        why: "People type questions. A title that matches the question (“How to…”, “Best … for …”, “A vs B”) is what search and AI answers match to.",
        howToFix: "Rewrite the title as the exact question this video answers, query words first, about 60 characters.",
        scope: "post",
        postId: p.id,
        field: "videoTitle",
        current: p.title,
        fixType: "ai",
        limit: 100,
      });
    }

    if (p.title.length > 70) {
      c.add({
        id: `video-title-length:${p.id}`,
        ruleKey: "video-title-length",
        group: "Title length",
        title: `Title is ${p.title.length} characters and gets cut off: ${label}`,
        severity: "low",
        pillar: "Hygiene",
        why: "Search results and AI cards show about 60 to 70 characters. The words after that are invisible.",
        howToFix: "Front-load the query and trim to about 60 characters.",
        scope: "post",
        postId: p.id,
        field: "videoTitle",
        current: p.title,
        fixType: "ai",
        limit: 100,
      });
    }

    if (HYPE.test(p.title) || capsWords(p.title) >= 3) {
      c.add({
        id: `video-title-hype:${p.id}`,
        ruleKey: "video-title-hype",
        group: "Evergreen titles",
        title: `Hype-style title: ${label}`,
        severity: "low",
        pillar: "Hygiene",
        why: "Evergreen beats viral. All-caps and hype words read as clickbait to people and to answer engines, and the title ages badly.",
        howToFix: "State the question and the payoff plainly.",
        scope: "post",
        postId: p.id,
        field: "videoTitle",
        current: p.title,
        fixType: "ai",
        limit: 100,
      });
    }

    const opening = openingText(d);
    const thin = d.length < 120;
    const noBluf = !thin && (wordCount(opening) < 8 || PROMO.test(opening.slice(0, 160)));
    if (thin || noBluf) {
      c.add({
        id: `video-description:${p.id}`,
        ruleKey: "video-description",
        group: "Answer-first descriptions",
        title: thin ? `Description is almost empty (${d.length} chars): ${label}` : `Description doesn't open with the answer: ${label}`,
        severity: "high",
        pillar: "AEO",
        playbookRule: 2,
        why: "The first two lines are what search shows and what AI engines quote. Links, promos or nothing at all there means another channel's answer gets quoted.",
        howToFix: "Line 1: the question. Line 2: “Short answer: …” with the number. Then the explanation, chapters, FAQ, brand and 3 to 5 hashtags.",
        scope: "post",
        postId: p.id,
        field: "videoDescription",
        current: d,
        fixType: "ai",
        limit: 5000,
      });
    }

    if (!short && (p.durationSec ?? 0) >= 180 && !TIMESTAMP.test(d)) {
      c.add({
        id: `video-chapters:${p.id}`,
        ruleKey: "video-chapters",
        group: "Chapters",
        title: `No chapters on a ${Math.round((p.durationSec ?? 0) / 60)}-minute video: ${label}`,
        severity: "medium",
        pillar: "AEO",
        playbookRule: 4,
        why: "Chapters become “key moments” that Google and AI engines link to directly. Each section question you say can be its own answer.",
        howToFix: "Add at least three timestamps to the description, starting at 0:00, each chapter at least 10 seconds long, named as the question each part answers.",
        scope: "post",
        postId: p.id,
        field: "videoDescription",
        current: d,
        fixType: "ai",
        limit: 5000,
      });
    }

    if (!short && d.length >= 120 && !/\?/.test(d.split("\n").slice(1).join("\n"))) {
      c.add({
        id: `video-faq:${p.id}`,
        ruleKey: "video-faq",
        group: "FAQ in description",
        title: `No FAQ lines in the description: ${label}`,
        severity: "low",
        pillar: "AEO",
        playbookRule: 7,
        why: "Two or three questions with one-line answers give engines ready-made answer pairs to lift.",
        howToFix: "Add an FAQ block: 2 to 3 questions people type, each answered in one sentence.",
        scope: "post",
        postId: p.id,
        field: "videoDescription",
        current: d,
        fixType: "ai",
        limit: 5000,
      });
    }

    if (!short && d.length >= 120 && !hasUrl(d) && !SOURCE_WORDS.test(d)) {
      c.add({
        id: `video-source:${p.id}`,
        ruleKey: "video-source",
        group: "Sources in description",
        title: `No source behind the facts: ${label}`,
        severity: "low",
        pillar: "GEO",
        playbookRule: 6,
        why: "Cited facts are what AI engines pull. Unsourced claims get skipped.",
        howToFix: "Name (and link) where the main fact or number comes from.",
        scope: "post",
        postId: p.id,
        field: "videoDescription",
        current: d,
        fixType: "ai",
        limit: 5000,
      });
    }

    if (name && d.length > 0 && countOccurrences(d, name) === 0 && !hasUrl(d)) {
      c.add({
        id: `video-brand:${p.id}`,
        ruleKey: "video-brand",
        group: "Brand in description",
        title: `Brand isn't named in the description: ${label}`,
        severity: "low",
        pillar: "GEO",
        playbookRule: 8,
        why: "Repeated brand mentions next to the answer are what get you named inside AI answers.",
        howToFix: `Mention “${name}” and your website near the end of the description.`,
        scope: "post",
        postId: p.id,
        field: "videoDescription",
        current: d,
        fixType: "ai",
        limit: 5000,
      });
    }

    if (p.tags.length === 0) {
      c.add({
        id: `video-tags:${p.id}`,
        ruleKey: "video-tags",
        group: "Tags",
        title: `No tags: ${label}`,
        severity: "medium",
        pillar: "Hygiene",
        why: "Tags help YouTube with misspellings and variants of the query. The exact question should be the first tag.",
        howToFix: "Add 10 to 15 tags: the exact query first, then variants, entities and local variants.",
        scope: "post",
        postId: p.id,
        field: "videoTags",
        current: "",
        fixType: "ai",
        limit: 500,
      });
    } else if (p.tags.length > 30) {
      c.add({
        id: `video-tags:${p.id}`,
        ruleKey: "video-tags",
        group: "Tags",
        title: `${p.tags.length} tags looks like keyword stuffing: ${label}`,
        severity: "medium",
        pillar: "Hygiene",
        why: "Keyword stuffing hurts more than it helps. A few precise tags beat a long list.",
        howToFix: "Keep 10 to 15 tags that match this one query.",
        scope: "post",
        postId: p.id,
        field: "videoTags",
        current: p.tags.join(", "),
        fixType: "ai",
        limit: 500,
      });
    }

    const tags = hashtagsIn(d);
    if (tags.length > 15) {
      c.add({
        id: `video-hashtags:${p.id}`,
        ruleKey: "video-hashtags",
        group: "Hashtag count",
        title: `${tags.length} hashtags in the description: ${label}`,
        severity: tags.length > 60 ? "high" : "medium",
        pillar: "Hygiene",
        why:
          tags.length > 60
            ? "Over 60 hashtags and YouTube ignores every hashtag on the video."
            : "Long hashtag lists read as spam. YouTube shows the first three above the title, so make those count.",
        howToFix: "Keep 3 to 5 specific hashtags.",
        scope: "post",
        postId: p.id,
        field: "videoDescription",
        current: d,
        fixType: "ai",
        limit: 5000,
      });
    }
  }
}

function auditCadence(s: ChannelSnapshot, c: Collector) {
  const dates = s.posts
    .map((p) => (p.publishedAt ? Date.parse(p.publishedAt) : NaN))
    .filter((t) => Number.isFinite(t))
    .sort((a, b) => b - a);
  if (dates.length < 2) return;
  c.rule("upload-cadence", "Freshness", "medium", "Consistency");
  const daysSinceLast = (Date.parse(s.fetchedAt) - dates[0]) / 86_400_000;
  const gaps = dates.slice(0, -1).map((t, i) => (t - dates[i + 1]) / 86_400_000).sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)];
  if (daysSinceLast > 45 || median > 30) {
    c.add({
      id: "upload-cadence",
      ruleKey: "upload-cadence",
      group: "Freshness",
      title:
        daysSinceLast > 45
          ? `No new ${PLATFORMS[s.platform].postLabel} in ${Math.round(daysSinceLast)} days`
          : `Usually ${Math.round(median)} days between ${PLATFORMS[s.platform].postLabel}s`,
      severity: "medium",
      pillar: "Consistency",
      why: "Engines favor sources that keep answering their topic. A steady rhythm of one question per video builds a topic cluster they trust.",
      howToFix:
        "Pick one weekly slot. Use the “Follow-up questions” list from Script Studio as your backlog: each one is the next video.",
      scope: "channel",
      field: "cadence",
      current: "",
      fixType: "manual",
    });
  } else c.passed.push("Posting regularly");
}

function auditProfile(s: ChannelSnapshot, c: Collector) {
  const p = PLATFORMS[s.platform];
  const bio = s.description.trim();
  const name = s.name.trim();

  c.rule("profile-bio", p.bioLabel, bio ? "high" : "critical", "GEO");
  if (!bio || bio.length < Math.min(60, p.bioLimit * 0.5)) {
    c.add({
      id: "profile-bio",
      ruleKey: "profile-bio",
      group: p.bioLabel,
      title: bio ? `${p.bioLabel} is too thin to say what you answer` : `No ${p.bioLabel.toLowerCase()}`,
      severity: bio ? "high" : "critical",
      pillar: "GEO",
      why: "AI engines describe you from this line. It has to say who you are, the topic you answer, for whom and where, or they can't cite you.",
      howToFix: `Write one line: what you help with + for whom + where, then a call to action. ${p.bioLimit} characters max.`,
      scope: "channel",
      field: "bio",
      current: bio,
      fixType: "ai",
      limit: p.bioLimit,
    });
  } else c.passed.push(`${p.bioLabel} says what you do`);

  c.rule("profile-link", "Link in bio", "medium", "GEO");
  if (!s.website && !hasUrl(bio)) {
    c.add({
      id: "profile-link",
      ruleKey: "profile-link",
      group: "Link in bio",
      title: "No website link on the profile",
      severity: "medium",
      pillar: "GEO",
      playbookRule: 8,
      why: "The link ties this profile to your site and your other channels: the same brand, everywhere. That's what gets you named in AI answers.",
      howToFix: "Add your website to the profile's link field.",
      scope: "channel",
      field: "website",
      current: "",
      fixType: "manual",
    });
  } else c.passed.push("Website linked");

  c.rule("profile-location", "Location", "low", "GEO");
  if (!s.location?.trim()) {
    c.add({
      id: "profile-location",
      ruleKey: "profile-location",
      group: "Location",
      title: "No location on the profile",
      severity: "low",
      pillar: "GEO",
      why: "Local answers win local searches. Say your city or country in the profile (or the bio) if your audience is local.",
      howToFix: "Add your city/country to the profile, or mention it in the bio.",
      scope: "channel",
      field: "location",
      current: "",
      fixType: "manual",
    });
  }

  if (["instagram", "tiktok", "x", "linkedin"].includes(s.platform)) {
    c.rule("profile-name", "Searchable name field", "low", "AEO");
    if (name && !/[|·•–—:-]/.test(name) && name.split(/\s+/).length <= 2) {
      c.add({
        id: "profile-name",
        ruleKey: "profile-name",
        group: "Searchable name field",
        title: "Name field has no topic keyword",
        severity: "low",
        pillar: "AEO",
        why: "The name field is searchable on Instagram, TikTok and X. Adding your topic (“Riya | Money tips”) puts you in topic searches.",
        howToFix: "Add your niche keyword after your name.",
        scope: "channel",
        field: "displayName",
        current: name,
        fixType: "ai",
        limit: s.platform === "instagram" ? 64 : 50,
      });
    }
  }

  // Captions
  const posts = s.posts;
  if (!posts.length) return;
  c.rule("caption-first-line", "Captions open with the answer", "high", "AEO", posts.length);
  c.rule("caption-thin", "Caption depth", "medium", "AEO", posts.length);
  c.rule("caption-hashtags", "Hashtag count", "medium", "Hygiene", posts.length);
  c.rule("caption-brand", "Brand in captions", "low", "GEO", posts.length);

  const maxTags = HASHTAG_MAX[s.platform] ?? 8;
  for (const post of posts) {
    const text = post.description.trim();
    const label = postLabel(post);
    const first = text.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
    const firstClean = first.replace(/(^|\s)#[\p{L}\p{M}\p{N}_]+/gu, " ").trim();

    if (!/\?/.test(firstClean) && !(hasNumber(firstClean) && wordCount(firstClean) >= 6)) {
      c.add({
        id: `caption-first-line:${post.id}`,
        ruleKey: "caption-first-line",
        group: "Captions open with the answer",
        title: `First line isn't the question or the answer: ${label}`,
        severity: "high",
        pillar: "AEO",
        playbookRule: 1,
        why: "The first line is all that shows before “more”, and it's what gets indexed first. Lead with the question or the answer with its number.",
        howToFix: "Line 1: the question. Line 2: the short answer with one real number. Then the brand and a few hashtags.",
        scope: "post",
        postId: post.id,
        field: "caption",
        current: text,
        fixType: "ai",
        limit: p.captionLimit,
      });
    }

    if (text.replace(/(^|\s)#[\p{L}\p{M}\p{N}_]+/gu, "").trim().length < 100 && s.platform !== "x") {
      c.add({
        id: `caption-thin:${post.id}`,
        ruleKey: "caption-thin",
        group: "Caption depth",
        title: `Caption has almost no text for engines to read: ${label}`,
        severity: "medium",
        pillar: "AEO",
        playbookRule: 5,
        why: "Video alone gives search little to read. A caption with the answer, a real name and a number makes the post findable and quotable.",
        howToFix: "Write 2 to 4 lines: the question, the answer with one real number, a named source or example, then the brand.",
        scope: "post",
        postId: post.id,
        field: "caption",
        current: text,
        fixType: "ai",
        limit: p.captionLimit,
      });
    }

    const tags = hashtagsIn(text);
    if (tags.length > maxTags) {
      c.add({
        id: `caption-hashtags:${post.id}`,
        ruleKey: "caption-hashtags",
        group: "Hashtag count",
        title: `${tags.length} hashtags on ${label}`,
        severity: "medium",
        pillar: "Hygiene",
        why: `${p.hashtagAdvice} Long lists read as spam and dilute what the post is about.`,
        howToFix: `Keep ${maxTags} or fewer specific hashtags.`,
        scope: "post",
        postId: post.id,
        field: "caption",
        current: text,
        fixType: "ai",
        limit: p.captionLimit,
      });
    }

    const brandName = name.split(/[|·•–—:-]/)[0].trim();
    if (brandName && text && countOccurrences(text, brandName) === 0 && !hasUrl(text)) {
      c.add({
        id: `caption-brand:${post.id}`,
        ruleKey: "caption-brand",
        group: "Brand in captions",
        title: `Brand isn't named in the caption: ${label}`,
        severity: "low",
        pillar: "GEO",
        playbookRule: 8,
        why: "Brand mentions next to the answer are what get you named in AI answers.",
        howToFix: `End the caption with “${brandName}” or your website.`,
        scope: "post",
        postId: post.id,
        field: "caption",
        current: text,
        fixType: "ai",
        limit: p.captionLimit,
      });
    }
  }
}

export function runAudit(snapshot: ChannelSnapshot): AuditResult {
  const c = new Collector();
  if (snapshot.platform === "youtube") auditYouTube(snapshot, c);
  else {
    auditProfile(snapshot, c);
    auditCadence(snapshot, c);
  }
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  c.issues.sort((a, b) => order[a.severity] - order[b.severity]);
  return { snapshot, issues: c.issues, rules: Array.from(c.rules.values()), passed: c.passed };
}

export interface AuditScore {
  overall: number;
  pillars: Record<Pillar, number | null>;
}

/** Each rule costs its severity points times the share of items that fail it. */
export function scoreAudit(rules: RuleSummary[], openIssues: AuditIssue[]): AuditScore {
  const open = new Map<string, number>();
  for (const i of openIssues) open.set(i.ruleKey, (open.get(i.ruleKey) ?? 0) + 1);
  const totals: Record<Pillar, { max: number; lost: number }> = {
    AEO: { max: 0, lost: 0 },
    GEO: { max: 0, lost: 0 },
    Hygiene: { max: 0, lost: 0 },
    Consistency: { max: 0, lost: 0 },
  };
  let max = 0;
  let lost = 0;
  for (const r of rules) {
    if (r.checked <= 0) continue;
    const pts = SEVERITY_POINTS[r.severity];
    const share = Math.min(1, (open.get(r.ruleKey) ?? 0) / r.checked);
    max += pts;
    lost += pts * share;
    totals[r.pillar].max += pts;
    totals[r.pillar].lost += pts * share;
  }
  const pct = (m: number, l: number) => (m > 0 ? Math.round(100 * (1 - l / m)) : null);
  return {
    overall: pct(max, lost) ?? 100,
    pillars: {
      AEO: pct(totals.AEO.max, totals.AEO.lost),
      GEO: pct(totals.GEO.max, totals.GEO.lost),
      Hygiene: pct(totals.Hygiene.max, totals.Hygiene.lost),
      Consistency: pct(totals.Consistency.max, totals.Consistency.lost),
    },
  };
}

/** Short niche summary from recent titles, used as context for AI fixes. */
export function nicheFromSnapshot(s: ChannelSnapshot): string {
  const counts = new Map<string, number>();
  for (const p of s.posts) for (const w of contentWords(`${p.title}`)) counts.set(w, (counts.get(w) ?? 0) + 1);
  const top = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w]) => w);
  return [truncate(s.description, 200), top.length ? `Frequent topics: ${top.join(", ")}` : ""].filter(Boolean).join(" · ");
}
