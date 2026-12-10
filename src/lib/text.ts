/** Small text helpers shared by the generator, checker and audit. */

/** Average speaking pace used for timing: 150 words a minute. */
export const WORDS_PER_SECOND = 2.5;

export function words(text: string): string[] {
  return text
    .replace(/[‘’]/g, "'")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => /[\p{L}\p{M}\p{N}]/u.test(w));
}

export function wordCount(text: string): number {
  return words(text).length;
}

export function secondsFor(text: string): number {
  return wordCount(text) / WORDS_PER_SECOND;
}

export function timestamp(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return `${h ? `${h}:` : ""}${mm}:${String(sec).padStart(2, "0")}`;
}

/** Remove stage directions and placeholders: [B-roll], (on screen: …) */
export function spokenOnly(text: string): string {
  return text
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/^\s*(on[- ]screen|b-roll|broll|visual|cut to|scene)\s*:.*$/gim, " ")
    .replace(/[ \t]+/g, " ");
}

export function sentences(text: string): string[] {
  return text
    .replace(/\r/g, "")
    .split(/(?<=[.!?…।॥])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => /[\p{L}\p{M}\p{N}]/u.test(s));
}

/**
 * Word boundaries that also work for Devanagari (JS \b only knows ASCII).
 * Use with the "u" flag.
 */
export const WB_START = "(?<![\\p{L}\\p{M}\\p{N}])";
export const WB_END = "(?![\\p{L}\\p{M}\\p{N}])";
export function wordsRegex(list: string[], flags = "giu"): RegExp {
  return new RegExp(`${WB_START}(?:${list.join("|")})${WB_END}`, flags);
}

// "one", "ek" and "do" are left out on purpose: "no one", "one of the best",
// "ek baar", "do this" are not data points.
const NUMBER_WORDS = [
  // English
  "zero", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
  "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety",
  "hundred", "thousand", "million", "billion", "lakh", "lakhs", "crore", "crores",
  "percent", "dozen", "half", "quarter", "double", "triple",
  // Hinglish (Roman Hindi)
  "teen", "chaar", "char", "paanch", "panch", "chhe", "chheh", "saat", "aath", "nau", "das", "gyarah", "barah",
  "pandrah", "bees", "pachees", "pachchees", "tees", "chalis", "chaalis", "pachaas", "pachas", "sattar", "assi",
  "sau", "hazaar", "hazar", "hazaar", "karod", "karor", "pratishat", "aadha", "dedh", "dhai", "dugna",
  // Hindi (Devanagari)
  "तीन", "चार", "पांच", "पाँच", "छह", "सात", "आठ", "नौ", "दस", "बीस", "पच्चीस", "पचास", "सौ", "हज़ार", "हजार",
  "लाख", "करोड़", "करोड", "प्रतिशत", "आधा", "डेढ़", "ढाई",
];
const NUMBER_RE = new RegExp(
  `([\\d०-९][\\d०-९,.]*\\s*(%|k|m|bn|x)?|${WB_START}(?:${NUMBER_WORDS.join("|")})${WB_END}|[$₹€£¥]\\s*[\\d०-९])`,
  "giu",
);
/** Bare list markers such as "One:", "Pehli:" or "Do:" are not data points. */
const LIST_MARKER_RE = new RegExp(
  `${WB_START}(one|two|three|four|five|first|second|third|ek|do|teen|chaar|paanch|pehla|pehli|doosra|doosri|dusra|dusri|teesra|teesri|एक|दो|तीन|पहला|पहली|दूसरा|दूसरी|तीसरा|तीसरी|1|2|3|4|5)\\s*[:.]\\s`,
  "giu",
);

export function numbersIn(text: string): string[] {
  const cleaned = text.replace(LIST_MARKER_RE, " ");
  return cleaned.match(NUMBER_RE)?.map((m) => m.trim()) ?? [];
}

export function hasNumber(text: string): boolean {
  return numbersIn(text).length > 0;
}

export const STOPWORDS = new Set(
  (
    "a an the and or but if of to in on at for with by from as is are was were be been being it its this that these those " +
    "i you he she we they me him her us them my your our their his hers what which who whom whose when where why how " +
    "do does did doing have has had having can could should would will shall may might must not no yes so than then " +
    "too very just also only about into over under again further once here there all any both each few more most other " +
    "some such own same s t don isn aren wasn weren hasn haven hadn won wouldn shouldn couldn mustn let lets let's " +
    "get got go going gonna want really thing things like one two three right now up out off down still well even " +
    // Hinglish
    "hai hain ka ki ke ko se mein me aur toh ye yeh wo woh kya kaise kyun nahi nahin bhi hi ek par pe ho kar karo karna " +
    "karein kare aap hum main apne apna apni ab jo bahut sab kuch liye wala wali wale hota hoti hote tha thi the raha rahe " +
    "rahi sakte sakta chahiye jab agar lekin phir dekho chaliye bas matlab " +
    // Hindi
    "है हैं का की के को से में और तो ये यह वो वह क्या कैसे क्यों नहीं भी ही एक पर आप हम मैं अपने अब जो बहुत सब कुछ लिए"
  ).split(" "),
);

export function contentWords(text: string): string[] {
  return words(text.toLowerCase())
    .map((w) => w.replace(/[^\p{L}\p{M}\p{N}'-]/gu, ""))
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

/** Share of the query's content words that appear in the text (0..1). */
export function queryOverlap(query: string, text: string): number {
  const q = Array.from(new Set(contentWords(query)));
  if (q.length === 0) return 1;
  const t = new Set(contentWords(text));
  return q.filter((w) => t.has(w)).length / q.length;
}

/** "versatile.club" -> "versatile dot club"; "https://www.my-site.co.in/x" -> "my site dot co dot in" */
export function spokenDomain(website: string): string {
  const host = bareDomain(website);
  if (!host) return "";
  return host
    .split(".")
    .map((part) => part.replace(/-/g, " "))
    .join(" dot ");
}

export function bareDomain(website: string): string {
  const trimmed = website.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return url.hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return trimmed.replace(/^www\./i, "").toLowerCase();
  }
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function countOccurrences(haystack: string, needle: string): number {
  if (!needle.trim()) return 0;
  const re = new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${escapeRegExp(needle.trim())}(?=$|[^\\p{L}\\p{M}\\p{N}])`, "giu");
  return haystack.match(re)?.length ?? 0;
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

export function capitalize(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function hashtagify(text: string): string {
  const core = text
    .replace(/#/g, "")
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{M}\p{N}]/gu, ""))
    .filter(Boolean)
    .map((w, i) => (i === 0 ? w.toLowerCase() : capitalize(w.toLowerCase())))
    .join("");
  return core ? `#${core}` : "";
}

export function hashtagsIn(text: string): string[] {
  return text.match(/(^|\s)#[\p{L}\p{M}\p{N}_]+/gu)?.map((h) => h.trim()) ?? [];
}

const HINGLISH_WORDS = new Set(
  "hai hain kya kaise kyun mein aur toh nahi ke ki ka ko se aap hum kar karein chahiye yeh ye woh wo liye bhi hota hoti sakte matlab dekho chaliye".split(" "),
);

/** Rough language guess for a script: Hindi (Devanagari), Hinglish (Roman Hindi) or English. */
export function scriptLanguage(text: string): "hindi" | "hinglish" | "english" {
  const devanagari = (text.match(/[ऀ-ॿ]/g) ?? []).length;
  const latin = (text.match(/[A-Za-z]/g) ?? []).length;
  if (devanagari > latin) return "hindi";
  const w = words(text.toLowerCase()).map((x) => x.replace(/[^a-z]/g, ""));
  const hits = w.filter((x) => HINGLISH_WORDS.has(x)).length;
  return w.length && hits / w.length > 0.08 ? "hinglish" : "english";
}

/** "PT1H2M3S" -> 3723 seconds (YouTube video durations). */
export function parseIsoDuration(iso?: string): number | undefined {
  if (!iso) return undefined;
  const m = iso.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return undefined;
  const [, d, h, min, s] = m.map((x) => Number(x ?? 0));
  return d * 86400 + h * 3600 + min * 60 + s;
}

/** A real link or domain. Placeholders like "[yourbrand.com]" don't count. */
export function hasUrl(text: string): boolean {
  const real = text.replace(/\[[^\]]*\]/g, " ");
  return /(https?:\/\/|www\.)\S+|\b[\w-]+\.(com|in|io|co|club|net|org|ai|app|dev|me|tv|store|shop)\b/i.test(real);
}
