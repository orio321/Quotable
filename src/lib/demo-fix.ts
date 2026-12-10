/**
 * Template fixes used when no AI key is configured. They put the right
 * structure in the right place and leave [brackets] for the creator.
 */
import { ideaToQuestion } from "./demo";
import { FILLER, GREETING, VAGUE } from "./lint";
import type { FixRequest, FixResult } from "./schema";
import { contentWords, hashtagsIn, scriptLanguage, sentences, spokenDomain, truncate } from "./text";

interface FixLines {
  question: string;
  bluf: string;
  cred: string;
  section: string;
  source: string;
  faq: string;
  recap: (brand: string, site: string) => string;
  vague: (m: string) => string;
}

const LINES: Record<"english" | "hinglish" | "hindi", FixLines> = {
  english: {
    question: "[The exact question people search]?",
    bluf: "Short answer: [the complete answer in one sentence, with the key number in it].",
    cred: "Full disclosure: I've [what you did, tested or built], so this comes from doing it, not reading about it.",
    section: "So [the question this section answers]? [One or two sentence answer]. [The explanation, with a named example].",
    source: "According to [official source: a regulator, law or official help page], [the fact it confirms].",
    faq: "[Question people type]? [One-sentence answer]. [Second question]? [One-sentence answer]. [Third question]? [One-sentence answer].",
    recap: (brand, site) => `That's [topic in a few words]: [one-line summary]. I'm ${brand}, and the full guide is at ${site}.`,
    vague: (m) => `[exact name or number instead of “${m}”]`,
  },
  hinglish: {
    question: "[Woh exact sawaal jo log search karte hain]?",
    bluf: "Short answer: [ek line mein poora jawab, sabse zaroori number ke saath].",
    cred: "Full disclosure: maine [aapka experience: kya kiya, test kiya ya banaya], isliye yeh seedha experience se bata rahe hain.",
    section: "Toh [is section ka sawaal]? [Ek-do line mein jawab]. [Explanation, ek asli example ke saath].",
    source: "[Official source: regulator, kanoon ya official page] ke hisaab se, [woh fact jo isko confirm karta hai].",
    faq: "[Log jo sawaal type karte hain]? [Ek line ka jawab]. [Doosra sawaal]? [Ek line ka jawab]. [Teesra sawaal]? [Ek line ka jawab].",
    recap: (brand, site) => `Toh yeh tha [topic, kuch shabdon mein]: [ek line ka summary]. Main ${brand} se hoon, aur poori guide ${site} pe milegi.`,
    vague: (m) => `[“${m}” ki jagah exact naam ya number]`,
  },
  hindi: {
    question: "[वह सवाल जो लोग ठीक इसी तरह सर्च करते हैं]?",
    bluf: "सीधा जवाब: [एक लाइन में पूरा जवाब, सबसे ज़रूरी नंबर के साथ]।",
    cred: "पूरी बात साफ़ कर दें: मैंने [आपका अनुभव: क्या किया, टेस्ट किया या बनाया], इसलिए यह सीधे अनुभव से बता रहे हैं।",
    section: "तो [इस हिस्से का सवाल]? [एक-दो लाइन में जवाब]। [एक असली उदाहरण के साथ समझाइए]।",
    source: "[आधिकारिक स्रोत] के अनुसार, [वह तथ्य जो इसे पक्का करता है]।",
    faq: "[लोग जो सवाल टाइप करते हैं]? [एक लाइन का जवाब]। [दूसरा सवाल]? [एक लाइन का जवाब]।",
    recap: (brand, site) => `तो यह था [विषय]: [एक लाइन का सार]। मैं ${brand} से हूँ, और पूरी गाइड ${site} पर मिलेगी।`,
    vague: (m) => `[“${m}” की जगह सही नाम या नंबर]`,
  },
};

function paragraphs(script: string): string[] {
  const paras = script.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paras.length > 1) return paras;
  return sentences(script);
}

function fixScript(req: FixRequest): FixResult {
  const c = req.context;
  const L = LINES[scriptLanguage(req.current)];
  const paras = paragraphs(req.current);
  const brand = c.brand?.trim() || "[Your Brand]";
  const site = c.website?.trim() ? spokenDomain(c.website) : "[yourbrand dot com]";
  const q = c.targetQuestion?.trim() || L.question;
  const notes: string[] = [];
  const out = [...paras];

  switch (c.ruleNo) {
    case 1: {
      const firstSentences = sentences(out[0] ?? "");
      let dropped = 0;
      while (firstSentences.length && GREETING.test(firstSentences[0])) {
        firstSentences.shift();
        dropped++;
      }
      if (dropped) {
        if (firstSentences.length) out[0] = firstSentences.join(" ");
        else out.shift();
        notes.push("Removed the greeting so the question lands in the first 5 seconds.");
      }
      out.unshift(q.endsWith("?") ? q : `${q}?`);
      notes.push("Added the exact search question as the very first line.");
      break;
    }
    case 2: {
      let removed = 0;
      for (let i = 0; i < Math.min(3, out.length); i++) {
        const kept = sentences(out[i]).filter((s) => {
          const filler = FILLER.test(s);
          if (filler) removed++;
          return !filler;
        });
        out[i] = kept.join(" ");
      }
      const compact = out.filter(Boolean);
      out.splice(0, out.length, ...compact);
      const at = out[0]?.trim().endsWith("?") ? 1 : 0;
      out.splice(at, 0, L.bluf);
      notes.push("Inserted a “Short answer:” line right after the question. Put the real number in it.");
      if (removed) notes.push(`Cut ${removed} filler line${removed === 1 ? "" : "s"} like “in this video we will…”.`);
      break;
    }
    case 3:
      out.splice(Math.min(2, out.length), 0, L.cred);
      notes.push("Added a credibility line right after the answer.", "Fill in something specific you've done, not a title.");
      break;
    case 4:
      out.splice(Math.max(out.length - 1, 1), 0, L.section);
      notes.push("Added a section that opens with a spoken question.", "Rewrite the first line of each existing section as the question it answers.");
      break;
    case 5: {
      let replaced = 0;
      const fixed = out.map((p) =>
        p.replace(VAGUE, (m) => {
          replaced++;
          return L.vague(m);
        }),
      );
      out.splice(0, out.length, ...fixed);
      notes.push(
        replaced ? `Marked ${replaced} vague phrase${replaced === 1 ? "" : "s"} to swap for real names or numbers.` : "No vague phrases found. Add at least three exact figures.",
        "Take every number from your source, not from memory.",
      );
      break;
    }
    case 6:
      out.splice(Math.min(3, out.length), 0, L.source);
      notes.push("Added a spoken source line.", "Name the real source: AI engines skip claims with none.");
      break;
    case 7:
      out.splice(Math.max(out.length - 1, 0), 0, L.faq);
      notes.push("Added a rapid FAQ before the recap.", "Use questions from Google's “People also ask” or from your comments.");
      break;
    case 8:
      out.push(L.recap(brand, site));
      notes.push("Added a one-line recap with the brand and the spoken website.");
      break;
    default:
      notes.push("Template mode can't rewrite this automatically. Connect an AI key for a full rewrite.");
  }
  return { value: out.join("\n\n"), notes };
}

function topKeywords(texts: string[], n: number): string[] {
  const counts = new Map<string, number>();
  for (const t of texts) {
    const w = contentWords(t);
    for (let i = 0; i < w.length; i++) {
      counts.set(w[i], (counts.get(w[i]) ?? 0) + 1);
      if (i < w.length - 1) {
        const bi = `${w[i]} ${w[i + 1]}`;
        counts.set(bi, (counts.get(bi) ?? 0) + 1.5);
      }
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k)
    .slice(0, n);
}

export function buildDemoFix(req: FixRequest): FixResult {
  const c = req.context;
  const name = c.channelName?.trim() || "[Your channel]";
  const brand = c.brand?.trim() || name;
  const site = c.website?.trim() || "[yourbrand.com]";
  const loc = c.location?.trim();
  const limit = c.limit;

  switch (req.kind) {
    case "script":
      return fixScript(req);

    case "channelDescription": {
      const topics = topKeywords(c.recentTitles ?? [], 3);
      const value = [
        `${name} answers [the one topic you cover]${topics.length ? ` (${topics.join(", ")})` : ""} for [who you help]${loc ? ` in ${loc}` : ""}. Every video starts with the question and the short answer.`,
        "",
        "Questions we answer:",
        "• [Question people type #1]",
        "• [Question people type #2]",
        "• [Question people type #3]",
        "",
        "New videos every [day of the week].",
        `${brand} · ${site}`,
      ].join("\n");
      return {
        value: truncate(value, limit ?? 1000),
        notes: [
          "The first sentence now says who you are, what you answer and for whom.",
          "Your brand and website are named, so AI engines can connect your profiles.",
        ],
      };
    }

    case "channelKeywords": {
      const kws = topKeywords(c.recentTitles ?? [], 12);
      if (loc) kws.push(...kws.slice(0, 2).map((k) => `${k} ${loc.toLowerCase()}`));
      if (c.channelName) kws.unshift(c.channelName);
      return {
        value: Array.from(new Set(kws)).join(", ") || "[topic], [topic + city], [brand name], [main question]",
        notes: ["Pulled from the words your recent titles use most.", "Add your city or country if your audience is local."],
      };
    }

    case "videoTitle": {
      const t = c.title || req.current;
      const looksQuery = /^(how|what|why|which|best|top|is|are|can|should)\b|\bvs\b/i.test(t);
      const value = looksQuery ? truncate(ideaToQuestion(t, ""), 100) : "[The exact question people type about this video]";
      return {
        value,
        notes: [
          "Titles shaped like the search query match what people type and what AI engines answer.",
          looksQuery ? "Rephrased as the exact question." : `Rewrite “${truncate(t, 60)}” as the question it answers.`,
        ],
      };
    }

    case "videoDescription": {
      const t = c.title || "[the question this video answers]";
      const q = /\?$/.test(t) ? t : `[${t} as a question]?`;
      const existing = req.current.replace(/(^|\s)#[\p{L}\p{M}\p{N}_]+/gu, "").trim();
      const tags = hashtagsIn(req.current).slice(0, 5);
      const value = [
        q,
        "Short answer: [the complete answer in one sentence, with the key number].",
        "",
        existing || "[Two sentences that name the real entities and the source.]",
        "",
        "Chapters",
        "0:00 [The question]",
        "[0:15] [Section question 1]",
        "[0:45] [Section question 2]",
        "",
        "FAQ",
        "Q: [Question people type]? A: [One-sentence answer].",
        "Q: [Second question]? A: [One-sentence answer].",
        "",
        `${brand} · ${site}`,
        tags.length ? tags.join(" ") : "#[topic] #[topic2] #[city]",
      ].join("\n");
      return {
        value: truncate(value, limit ?? 5000),
        notes: [
          "The first two lines are now the question and the short answer. That's what search shows and AI quotes.",
          "Added chapters, an FAQ block and your brand.",
        ],
      };
    }

    case "videoTags": {
      const base = topKeywords([c.title ?? "", req.current], 10);
      const value = Array.from(new Set([(c.title ?? "").toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, "").trim(), ...base])).filter(Boolean).join(", ");
      return {
        value: truncate(value || "[exact query], [variant], [entity], [city]", 500),
        notes: ["The exact query comes first, then variants and entities.", "Kept under YouTube's 500-character limit."],
      };
    }

    case "bio": {
      const value = `[What you help with] for [who]${loc ? ` in ${loc}` : ""} · New [videos] every [day] · ${site}`;
      return {
        value: truncate(value, limit ?? 150),
        notes: ["Says what you answer, for whom and where, in one line.", "Ends with your link so engines can connect your profiles."],
      };
    }

    case "displayName":
      return {
        value: truncate(`${name} | [Niche keyword]`, limit ?? 64),
        notes: ["Profile name fields are searchable. Add the topic people search for."],
      };

    case "caption": {
      const first = sentences(req.current)[0] ?? "";
      const tags = hashtagsIn(req.current).slice(0, 5);
      const value = [
        /\?$/.test(first) ? first : "[The question this post answers]?",
        "Short answer: [the answer with one real number].",
        "",
        req.current.replace(/(^|\s)#[\p{L}\p{M}\p{N}_]+/gu, "").trim(),
        "",
        brand,
        tags.length ? tags.join(" ") : "#[topic] #[city]",
      ]
        .filter((l, i, arr) => !(l === "" && arr[i - 1] === ""))
        .join("\n");
      return {
        value: truncate(value, limit ?? 2200),
        notes: ["The first line is now the question, and the answer comes next.", "Trimmed the hashtags to a few specific ones."],
      };
    }
  }
}
