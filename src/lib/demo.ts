/**
 * Draft mode (no AI key): a complete, full-length script written in the
 * right rule order, in English or Hinglish. Every line is a real sentence;
 * only the facts the creator must supply (numbers, names, sources,
 * credentials) are left as [brackets], because inventing them would be
 * dishonest. Connect AI for scripts with the facts researched and written in.
 */
import { FORMATS } from "./platforms";
import type { Beat, ContentPack, StudioRequest } from "./schema";
import { HINDI_VERB, LANG_PACKS, type LangPack } from "./demo-langs";
import { WORDS_PER_SECOND, capitalize, contentWords, hashtagify, spokenDomain, truncate } from "./text";

const VERBS =
  "make|start|build|grow|learn|get|create|earn|save|invest|lose|gain|fix|choose|pick|find|use|write|edit|run|open|launch|become|buy|sell|apply|cook|travel|move|rank|post|film|shoot|record|price|hire|register|file|plan|study|prepare|pass|crack|improve|increase|reduce|clean|set up|setup";
const VERB_START = new RegExp(`^(${VERBS})\\b`, "i");
const NOT_CORE = new Set([
  ...VERBS.split("|"),
  "best", "top", "cheapest", "easiest", "good", "first", "time", "way", "ways", "under", "small",
  // Hinglish question and filler words
  "kitna", "kitne", "kitni", "kaunsa", "kaunse", "kaun", "kab", "kahan", "har", "sabse", "accha", "acha",
  "mahine", "mahina", "saal", "din", "paisa", "paise", "log", "kaam", "tareeka", "tarika", "baare",
]);

const lowerFirst = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const HINGLISH_IDEA = /\b(kaise|kya|kyun|kyu|kaun|kaunsa|kitna|kitne|kitni|kab|kahan|mein|hai|hain|karein|kare|karna|chahiye|wala|liye)\b/i;

/* ================================================================== English */

export function ideaToQuestion(idea: string, location = ""): string {
  let s = idea.trim().replace(/\s+/g, " ");
  s = s.split(/\n|(?<=[.?!])\s/)[0].replace(/[.!]+$/, "").trim();
  if (!s) return "What should you know about this?";
  const lower = s.toLowerCase();
  let q: string;
  if (s.endsWith("?")) q = s;
  else if (/^how to\b/.test(lower)) q = `How do you ${s.slice(7).trim()}?`;
  else if (/^(how|what|why|which|when|where|who|is|are|can|should|does|do|will)\b/.test(lower)) q = `${s}?`;
  else if (/^(best|top)\b/.test(lower)) q = `What ${/^top\b/.test(lower) ? "are the" : "is the"} ${s}?`;
  else if (/\b(vs\.?|versus)\b/.test(lower)) q = `${s}: which is better?`;
  else if (VERB_START.test(lower)) q = `How do you ${lowerFirst(s)}?`;
  else q = `What should you know about ${lowerFirst(s)}?`;

  const loc = location.trim();
  if (loc && !q.toLowerCase().includes(loc.toLowerCase())) q = q.replace(/\?$/, ` in ${loc}?`);
  return capitalize(q);
}

export function questionToTopic(question: string): string {
  return question
    .replace(/\?$/, "")
    .replace(/: which is better$/i, "")
    .replace(/^(how do you|how to|how can i|how do i|what is the|what are the|what is|what are|what should you know about|why do|why is|which is the|is it worth|can you|should you)\s+/i, "")
    .trim();
}

/** The 1-3 key words of a topic ("cloud kitchen", "SIP"), keeping the original capitals. */
function coreOf(text: string, location: string): string {
  const loc = location.trim().toLowerCase();
  const original = new Map<string, string>();
  for (const tok of text.split(/\s+/)) {
    const clean = tok.replace(/[^\p{L}\p{M}\p{N}'-]/gu, "");
    if (clean && !original.has(clean.toLowerCase())) original.set(clean.toLowerCase(), clean);
  }
  const words = contentWords(text).filter((w) => !NOT_CORE.has(w) && w !== loc && !/^\d+$/.test(w));
  return words
    .slice(0, 3)
    .map((w) => {
      const o = original.get(w) ?? w;
      // Keep acronyms and brand casing (SIP, YouTube); lower-case ordinary capitalised words.
      return /^[A-Z0-9]{2,}$/.test(o) || /[a-z][A-Z]/.test(o) ? o : o.toLowerCase();
    })
    .join(" ");
}

export interface Phrases {
  topic: string;
  verb: boolean;
  core: string;
  headline: string;
  cost: string;
  time: string;
  beginner: string;
  alt: string;
  mistakes: string;
  worth: string;
}

/** Natural-sounding question templates for verb ideas ("start a …") and noun ideas ("budget phones"). */
export function phrasesFor(question: string, location: string, year: number): Phrases {
  const topic = lowerFirst(questionToTopic(question)) || "this";
  const verb = VERB_START.test(topic);
  const core = coreOf(topic, location) || topic;
  const Core = capitalize(core);
  return {
    topic,
    verb,
    core,
    headline: verb ? `How to ${topic}` : capitalize(topic),
    cost: verb ? `How much does it cost to ${topic}?` : `${Core}: how much does it cost?`,
    time: verb ? `How long does it take to ${topic}?` : `${Core}: what changed in ${year}?`,
    beginner: verb ? `What's the easiest way to ${topic} as a beginner?` : `${Core}: what should beginners pick?`,
    alt: verb ? `What's the cheapest way to ${topic}?` : `${Core} vs [alternative]: which is better?`,
    mistakes: verb ? `What are the most common mistakes when you ${topic}?` : `${Core}: what are the most common mistakes?`,
    worth: verb ? `Is it worth it to ${topic} in ${year}?` : `${Core}: is it worth it in ${year}?`,
  };
}

/* ================================================================= Hinglish */

const HI_VERB: Record<string, [present: string, infinitive: string]> = {
  start: ["start karein", "start karna"],
  make: ["banayein", "banana"],
  build: ["banayein", "banana"],
  create: ["banayein", "banana"],
  cook: ["banayein", "banana"],
  grow: ["grow karein", "grow karna"],
  learn: ["seekhein", "seekhna"],
  earn: ["kamayein", "kamana"],
  save: ["bachayein", "bachana"],
  invest: ["invest karein", "invest karna"],
  buy: ["khareedein", "khareedna"],
  sell: ["bechein", "bechna"],
  choose: ["chunein", "chunna"],
  pick: ["chunein", "chunna"],
  find: ["dhoondhein", "dhoondhna"],
  get: ["paayein", "paana"],
  lose: ["kam karein", "kam karna"],
  reduce: ["kam karein", "kam karna"],
  gain: ["badhayein", "badhana"],
  increase: ["badhayein", "badhana"],
  fix: ["theek karein", "theek karna"],
  open: ["kholein", "kholna"],
  become: ["banein", "banna"],
  run: ["chalayein", "chalana"],
  write: ["likhein", "likhna"],
  study: ["padhai karein", "padhai karna"],
  prepare: ["taiyari karein", "taiyari karna"],
  move: ["shift karein", "shift karna"],
  clean: ["saaf karein", "saaf karna"],
  film: ["shoot karein", "shoot karna"],
};

export interface HinglishParts {
  question: string;
  verbIdea: boolean;
  object: string;
  place: string;
  present: string;
  infinitive: string;
  oblique: string;
  /** The English verb the idea starts with ("start"), if any */
  verb?: string;
  core: string;
}

/** Turn an idea (English or Hinglish) into the Hinglish search question and its parts. */
export function hinglishParts(idea: string, location = ""): HinglishParts {
  let s = idea.trim().replace(/\s+/g, " ");
  s = s.split(/\n|(?<=[.?!])\s/)[0].replace(/[.!]+$/, "").trim();
  const loc = location.trim();
  const base: HinglishParts = { question: "", verbIdea: false, object: s, place: loc, present: "", infinitive: "", oblique: "", core: coreOf(s, loc) || s.toLowerCase() };
  if (!s) return { ...base, question: "Is baare mein kya jaanna zaroori hai?" };

  // Already Hinglish: keep the creator's own phrasing.
  if (HINGLISH_IDEA.test(s)) {
    return { ...base, question: capitalize(s.endsWith("?") ? s : `${s}?`) };
  }

  let rest = s.replace(/^how (?:to|do i|do you|can i|can you|should i)\s+/i, "");
  const vm = rest.match(VERB_START);
  if (vm) {
    const verb = vm[1].toLowerCase();
    let object = rest.slice(vm[1].length).trim().replace(/^(a|an|the)\s+/i, "");
    object = object.replace(/^(your|my|our)\s+/i, "apne ").replace(/\b(your|my|our)\b/gi, "apne");
    let place = loc;
    const inMatch = object.match(/^(.*\S)\s+in\s+(.+)$/i);
    if (inMatch) {
      object = inMatch[1];
      place = inMatch[2];
    }
    const [present, infinitive] = HI_VERB[verb] ?? [`${verb} karein`, `${verb} karna`];
    const oblique = infinitive.replace(/na$/, "ne");
    const question = capitalize(`${place ? `${place} mein ` : ""}${object} kaise ${present}?`);
    return { question, verbIdea: true, verb, object, place, present, infinitive, oblique, core: coreOf(object, place) || object.toLowerCase() };
  }

  rest = s;
  const lower = rest.toLowerCase();
  const where = loc && !lower.includes(loc.toLowerCase()) ? ` ${loc} mein` : "";
  if (/^top\b/.test(lower)) return { ...base, question: `${capitalize(rest)}${where} kaunse hain?` };
  if (/^best\b/.test(lower)) return { ...base, question: `${capitalize(rest)}${where} kaunsa hai?` };
  if (/\b(vs\.?|versus)\b/.test(lower)) return { ...base, question: `${capitalize(rest)}: kaunsa better hai?` };
  if (/^(how|what|why|which|when|where|who|is|are|can|should|does|do|will)\b/.test(lower)) {
    // People often search these in English. Keep the English query.
    return { ...base, question: ideaToQuestion(rest, loc) };
  }
  return { ...base, question: `${capitalize(rest)}${where} ke baare mein kya jaanna zaroori hai?` };
}

/* ============================================================ Draft builder */

interface Draft {
  question: string;
  core: string;
  headline: string;
  bluf: string;
  credibility: string;
  sections: Beat[];
  faqSay: string;
  recap: string;
  reelNumber: string;
  related: string[];
  faq: { question: string; answer: string }[];
  titles: { text: string; angle: string }[];
  descriptionOpening: string;
  descriptionBody: string;
  thumbnail: string[];
  pinned: string;
  repurposeCaption: string;
  extraTags: string[];
}

function englishDraft(req: StudioRequest, year: number, brand: string, site: string): Draft {
  const question = ideaToQuestion(req.idea, req.location);
  const p = phrasesFor(question, req.location, year);
  const t = p.topic;
  const minutes = req.duration <= 60 ? `${req.duration} seconds` : `${Math.round(req.duration / 60)} minutes`;
  const credibility = req.credibility
    ? `Full disclosure: ${req.credibility.replace(/\.$/, "")}, so this comes from doing it, not reading about it.`
    : req.brand.trim()
      ? `Full disclosure: at ${req.brand.trim()} we've [what you've done, tested or built around this], so this comes from doing it, not reading about it.`
      : "Full disclosure: I've [what you've done, tested or built around this], so this comes from doing it, not reading about it.";

  const sections: Beat[] = [
    {
      rule: "section",
      label: "Section: what you need first",
      say: p.verb
        ? `So what do you need before you ${t}? Three things. One: [the first thing, named exactly]. Two: [the second thing], which usually takes about [timeframe]. Three: [the third thing]. Get these three right and everything after is much easier.`
        : `So what should you check before you pick a ${p.core}? Three things. One: [the first thing to check, named exactly]. Two: [the second thing, with an exact number]. Three: [the third thing]. If an option fails any of these three, skip it.`,
      onScreen: "3 things: [1] · [2] · [3]",
      chapterTitle: p.verb ? "What do you need first?" : "What should you check?",
    },
    {
      rule: "section",
      label: "Section: cost",
      say: `${p.cost} Plan for about [amount] to start, and about [amount] a month after that. According to [official source], [the fact that backs this up]. The cost most people forget is [the hidden cost].`,
      onScreen: "[₹ / $ amount] to start · [amount]/month · Source: [name]",
      chapterTitle: "What does it cost?",
    },
    {
      rule: "section",
      label: "Section: the steps",
      say: "So what are the steps? Four steps. One: [first step]. Two: [second step]. Three: [third step]. Four: [fourth step]. Most people get stuck on step [number], so give that one the most time.",
      onScreen: "Step 1 → 2 → 3 → 4",
      chapterTitle: "What are the steps?",
    },
    {
      rule: "section",
      label: "Section: A vs B",
      say: "[Option A] vs [Option B]: which one should you pick? Pick [Option A] if [your situation]. Pick [Option B] if [your situation]. For most beginners, [your verdict] is the better choice, because [the reason, with one real number].",
      onScreen: "[Option A] vs [Option B] comparison table",
      chapterTitle: "A vs B: which to pick?",
    },
    {
      rule: "section",
      label: "Section: the common mistake",
      say: "What's the most common mistake? [The mistake, named exactly]. It usually costs people about [amount or time]. Instead, [what to do], and check it every [how often].",
      onScreen: "Mistake ✗ → Fix ✓",
      chapterTitle: "The most common mistake",
    },
    {
      rule: "section",
      label: "Section: how long it takes",
      say: p.verb
        ? `${p.time} Usually about [timeframe]. The slowest part is [the step], because [the reason]. You can speed it up by [the shortcut].`
        : `${p.time} [What changed, with the exact date or number]. That matters because [the reason], so [what to do about it].`,
      onScreen: p.verb ? "[timeframe]" : `${year}: [what changed]`,
      chapterTitle: p.verb ? "How long does it take?" : `What changed in ${year}?`,
    },
    {
      rule: "section",
      label: "Section: who it's for",
      say: "Who is this right for? If you're [situation one] or [situation two], it's a good fit. If you're [situation three], start with [the alternative] first.",
      onScreen: "✓ For: [who] · ✗ Not for: [who]",
      chapterTitle: "Who is this for?",
    },
  ];

  const related = [p.cost, p.time, p.beginner, p.alt, p.mistakes, p.worth];
  return {
    question,
    core: p.core,
    headline: p.headline,
    bluf: p.verb
      ? `Short answer: you can ${t} in about [timeframe] with roughly [amount], as long as you get [the one thing that matters most] right.`
      : `Short answer: for most people, [your pick] is the best ${p.core}, because [the main reason, with one number].`,
    credibility,
    sections,
    faqSay: `${p.worth} Yes, if [your condition]. ${p.beginner} Start with [the simplest option]. ${p.alt} [The option], at about [amount].`,
    recap: `That's ${p.verb ? `how to ${t}` : t}: [the three things you need], [what it costs], and [the one mistake to avoid]. I'm ${brand}, and the full checklist is at ${site}.`,
    reelNumber: "[One exact number or name that proves the answer], according to [source].",
    related,
    faq: [
      { question: p.cost, answer: "[One sentence with the exact figure]." },
      { question: p.time, answer: "[One sentence with the timeframe]." },
      { question: p.worth, answer: "[One-sentence verdict and who it's for]." },
    ],
    titles: [
      { text: truncate(question, 100), angle: "Exact question (best for search and AI answers)" },
      { text: truncate(`${p.headline}: the short answer (${year})`, 100), angle: "Answer promise + year" },
      { text: truncate(p.verb ? `[Number] things to know before you ${t}` : `[Number] things to know about ${p.core}`, 100), angle: "Number + outcome" },
      { text: truncate(`${p.headline}, explained in ${minutes}`, 100), angle: "Time-boxed explainer" },
      { text: truncate(`[Option A] vs [Option B]: ${p.core}`, 100), angle: "A vs B comparison" },
    ],
    descriptionOpening: `${question}\nShort answer: [the complete answer in one sentence, with the key number].`,
    descriptionBody: `${p.headline}, explained: [two sentences that name the real entities: companies, laws, places, amounts].\n\nSource: [the official page or document behind the main number].`,
    thumbnail: [truncate(p.core.toUpperCase(), 28), "THE SHORT ANSWER", "[KEY NUMBER]"],
    pinned: `Short answer: [your one-sentence answer]. What should I answer next: “${related[0]}” or “${related[3]}”?`,
    repurposeCaption: `${question}\n\nShort answer: [the answer with the key number].`,
    extraTags: [p.verb ? `how to ${t.toLowerCase()}` : t.toLowerCase(), `${p.core} cost`, `${p.core} for beginners`, `best ${p.core}`],
  };
}

function hinglishDraft(req: StudioRequest, year: number, brand: string, site: string): Draft {
  const h = hinglishParts(req.idea, req.location);
  const core = h.core;
  const Core = capitalize(core);
  const where = h.place ? `${h.place} mein ` : "";
  const subject = h.verbIdea ? `${where}${h.object} ${h.infinitive}` : core;
  const subjectOblique = h.verbIdea ? `${where}${h.object} ${h.oblique}` : core;
  const headline = h.verbIdea ? capitalize(`${where}${h.object} kaise ${h.present}`) : capitalize(h.object);
  const minutes = req.duration <= 60 ? `${req.duration} second` : `${Math.round(req.duration / 60)} minute`;

  const cost = h.verbIdea ? capitalize(`${subjectOblique} mein kitna kharcha aata hai?`) : `${Core} ka kitna kharcha aata hai?`;
  const time = h.verbIdea ? capitalize(`${subjectOblique} mein kitna time lagta hai?`) : `${Core}: ${year} mein kya badla hai?`;
  const worth = h.verbIdea ? `Kya ${year} mein ${subject} worth it hai?` : `Kya ${year} mein ${core} worth it hai?`;
  const beginner = h.verbIdea ? `Beginners ke liye sabse aasaan tareeka kya hai?` : `${Core}: beginners ko kya chunna chahiye?`;
  const alt = h.verbIdea ? `Sabse sasta tareeka kya hai?` : `${Core} vs [alternative]: kaunsa better hai?`;
  const mistakes = h.verbIdea ? capitalize(`${h.object} ${h.oblique} mein sabse common galtiyan kya hain?`) : `${Core}: sabse common galtiyan kya hain?`;

  const credibility = req.credibility
    ? `Full disclosure: ${req.credibility.replace(/\.$/, "")}, isliye yeh seedha experience se bata rahe hain.`
    : req.brand.trim()
      ? `Full disclosure: ${req.brand.trim()} mein humne [aapka experience: kya kiya, test kiya ya banaya], isliye yeh seedha experience se bata rahe hain.`
      : "Full disclosure: maine [aapka experience: kya kiya, test kiya ya banaya], isliye yeh seedha experience se bata rahe hain.";

  const sections: Beat[] = [
    {
      rule: "section",
      label: "Section: sabse pehle kya chahiye",
      say: h.verbIdea
        ? `Toh ${h.object} ${h.oblique} ke liye sabse pehle kya chahiye? Teen cheezein. Pehli: [pehli zaroori cheez, exact naam ke saath]. Doosri: [doosri cheez], jisme lagbhag [kitna time] lagta hai. Teesri: [teesri cheez]. Yeh teen sahi hain toh aage sab aasaan hai.`
        : `Toh ${core} chunne se pehle kya dekhna chahiye? Teen cheezein. Pehli: [pehli cheez, exact naam ke saath]. Doosri: [doosri cheez, exact number ke saath]. Teesri: [teesri cheez]. Jo option in teeno mein fail ho, usko chhod dijiye.`,
      onScreen: "3 cheezein: [1] · [2] · [3]",
      chapterTitle: h.verbIdea ? "Sabse pehle kya chahiye?" : "Kya dekhna chahiye?",
    },
    {
      rule: "section",
      label: "Section: kharcha",
      say: `${cost} Shuruaat mein lagbhag [₹ amount] aur uske baad har mahine [₹ amount] ka plan rakhiye. [Official source] ke hisaab se, [woh fact jo isko confirm karta hai]. Jo kharcha log aksar bhool jaate hain, woh hai [hidden cost].`,
      onScreen: "₹[amount] shuruaat · ₹[amount]/mahina · Source: [naam]",
      chapterTitle: "Kitna kharcha aata hai?",
    },
    {
      rule: "section",
      label: "Section: steps",
      say: "Toh steps kya hain? Chaar steps. Pehla: [pehla step]. Doosra: [doosra step]. Teesra: [teesra step]. Chautha: [chautha step]. Zyada log step [number] pe atakte hain, isliye uspe sabse zyada dhyan dijiye.",
      onScreen: "Step 1 → 2 → 3 → 4",
      chapterTitle: "Step by step kaise karein?",
    },
    {
      rule: "section",
      label: "Section: A vs B",
      say: "[Option A] vs [Option B]: kaunsa chunein? [Option A] lijiye agar [aapki situation]. [Option B] lijiye agar [aapki situation]. Zyadatar beginners ke liye [aapka verdict] behtar hai, kyunki [wajah, ek asli number ke saath].",
      onScreen: "[Option A] vs [Option B] table",
      chapterTitle: "A vs B: kaunsa chunein?",
    },
    {
      rule: "section",
      label: "Section: sabse common galti",
      say: "Sabse common galti kya hai? [Galti ka exact naam]. Isme log aksar [amount ya time] gawa dete hain. Iski jagah [kya karna chahiye], aur har [kitne time mein] check karte rahiye.",
      onScreen: "Galti ✗ → Sahi tareeka ✓",
      chapterTitle: "Sabse common galti",
    },
    {
      rule: "section",
      label: "Section: kitna time",
      say: h.verbIdea
        ? `${time} Aam taur par lagbhag [timeframe]. Sabse zyada time [kaunsa step] mein lagta hai, kyunki [wajah]. Isko jaldi karne ka tareeka hai [shortcut].`
        : `${time} [Kya badla, exact date ya number ke saath]. Iska matlab hai [kya farak padta hai], isliye [ab kya karein].`,
      onScreen: h.verbIdea ? "[timeframe]" : `${year}: [kya badla]`,
      chapterTitle: h.verbIdea ? "Kitna time lagta hai?" : `${year} mein kya badla?`,
    },
    {
      rule: "section",
      label: "Section: kiske liye sahi hai",
      say: "Yeh kiske liye sahi hai? Agar aap [situation 1] ya [situation 2] mein hain, toh yeh aapke liye hai. Agar [situation 3], toh pehle [alternative] se shuru kijiye.",
      onScreen: "✓ Kiske liye: [kaun] · ✗ Kiske liye nahi: [kaun]",
      chapterTitle: "Kiske liye sahi hai?",
    },
  ];

  const related = [cost, time, beginner, alt, mistakes, worth];
  return {
    question: h.question,
    core,
    headline,
    bluf: h.verbIdea
      ? "Short answer: lagbhag [₹ amount] aur [kitna time] mein yeh ho jaata hai, bas [sabse zaroori cheez] sahi honi chahiye."
      : `Short answer: zyadatar logon ke liye [aapka pick] sabse best ${core} hai, kyunki [main wajah, ek number ke saath].`,
    credibility,
    sections,
    faqSay: `${worth} Haan, agar [aapki condition]. ${beginner} [Sabse aasaan option] se shuru kijiye. ${alt} [Option], lagbhag [amount] mein.`,
    recap: `Toh yeh tha ${h.verbIdea ? `${subjectOblique} ka tareeka` : `${core} ka poora jawab`}: [teen zaroori cheezein], [kharcha], aur [ek galti jo avoid karni hai]. Main ${brand} se hoon, aur poori checklist ${site} pe milegi.`,
    reelNumber: "[Ek exact number ya naam jo jawab ko prove kare], [source] ke hisaab se.",
    related,
    faq: [
      { question: cost, answer: "[Ek line ka jawab, exact amount ke saath]." },
      { question: time, answer: "[Ek line ka jawab]." },
      { question: worth, answer: "[Ek line ka verdict, aur kiske liye sahi hai]." },
    ],
    titles: [
      { text: truncate(h.question, 100), angle: "Exact question (best for search and AI answers)" },
      { text: truncate(`${headline} (${year}) | Poori jaankari`, 100), angle: "Answer promise + year" },
      { text: truncate(h.verbIdea ? `[Number] baatein jo ${h.object} ${h.oblique} se pehle jaan lo` : `[Number] baatein jo ${core} se pehle jaan lo`, 100), angle: "Number + outcome" },
      { text: truncate(`${headline}, ${minutes} mein samjhiye`, 100), angle: "Time-boxed explainer" },
      { text: truncate(`[Option A] vs [Option B]: ${core}`, 100), angle: "A vs B comparison" },
    ],
    descriptionOpening: `${h.question}\nShort answer: [ek line mein poora jawab, number ke saath].`,
    descriptionBody: `${headline}, poori jaankari: [do lines jo asli naam batayein: company, kanoon, jagah, amount].\n\nSource: [official page ya document].`,
    thumbnail: [truncate(core.toUpperCase(), 28), "SEEDHA JAWAB", "[KEY NUMBER]"],
    pinned: `Short answer: [aapka ek line ka jawab]. Agla video kis par banaun: “${related[0]}” ya “${related[3]}”? Comment mein bataiye!`,
    repurposeCaption: `${h.question}\n\nShort answer: [jawab, number ke saath].`,
    extraTags: [
      h.question.replace(/\?$/, "").toLowerCase(),
      h.verbIdea ? `${h.object} kaise ${h.present}`.toLowerCase() : core,
      req.idea.trim().toLowerCase().slice(0, 90),
      `${core} hindi`,
      `${core} in hindi`,
      `${core} kharcha`,
    ],
  };
}

/** Draft in any language that has a template pack (Hindi, Spanish, Tamil, …). */
function packDraft(req: StudioRequest, year: number, brandIn: string, L: LangPack): Draft {
  const brand = brandIn;
  const site = req.website.trim() ? spokenDomain(req.website).replace(/ dot /g, ` ${L.dot} `) : "[yourbrand dot com]";
  const idea = req.idea.trim().replace(/\s+/g, " ").split(/\n/)[0];
  const asked = /[?？؟]$/.test(idea);
  const clean = idea.replace(/[.!?？؟।]+$/, "").trim();

  // Hindi: turn English "how to <verb> …" ideas into a real Hindi question.
  let T = capitalize(clean);
  let question = asked ? capitalize(idea) : `${T}: ${L.whatToKnow}`;
  if (L === LANG_PACKS.Hindi) {
    const h = hinglishParts(idea, req.location);
    if (h.verbIdea && h.verb) {
      const object = h.object.replace(/\bapne\b/gi, "अपने");
      T = `${h.place ? `${h.place} में ` : ""}${object} कैसे ${HINDI_VERB[h.verb] ?? `${h.verb} करें`}`;
      question = `${T}?`;
    }
  } else if (req.location.trim() && !clean.toLowerCase().includes(req.location.trim().toLowerCase()) && !asked) {
    T = `${T} (${req.location.trim()})`;
    question = `${T}: ${L.whatToKnow}`;
  }

  const core = coreOf(clean, req.location) || clean.toLowerCase();
  const q = L.q;
  const related = [`${T}: ${q.cost}`, `${T}: ${q.time}`, q.beginner, q.alt, q.mistakes, `${T}: ${q.worth(year)}`];
  return {
    question,
    core,
    headline: T,
    bluf: L.bluf,
    credibility: req.credibility ? `${L.cred.split(":")[0]}: ${req.credibility.replace(/[.।]$/, "")}.` : req.brand.trim() ? L.credBrand(req.brand.trim()) : L.cred,
    sections: L.sections(T, q).map((s) => ({ rule: "section", ...s })),
    faqSay: `${T}: ${q.worth(year)} ${L.faqAnswers.worth} ${q.beginner} ${L.faqAnswers.beginner} ${q.alt} ${L.faqAnswers.alt}`,
    recap: L.recap(T, brand, site),
    reelNumber: L.reelNumber,
    related,
    faq: [
      { question: related[0], answer: L.descFaqAnswers[0] },
      { question: related[1], answer: L.descFaqAnswers[1] },
      { question: related[5], answer: L.descFaqAnswers[2] },
    ],
    titles: [
      { text: truncate(question, 100), angle: "Exact question (best for search and AI answers)" },
      { text: truncate(L.titles.short(T, year), 100), angle: "Answer promise + year" },
      { text: truncate(L.titles.things(T), 100), angle: "Number + outcome" },
      { text: truncate(L.titles.explained(T, L.titles.duration(req.duration)), 100), angle: "Time-boxed explainer" },
      { text: truncate(`[A] vs [B]: ${T}`, 100), angle: "A vs B comparison" },
    ],
    descriptionOpening: `${question}\n${L.descAnswer}`,
    descriptionBody: L.descBody(T),
    thumbnail: [truncate(core.toUpperCase(), 28), L.thumb, "[KEY NUMBER]"],
    pinned: L.pinned(related[0], related[3]),
    repurposeCaption: `${question}\n\n${L.descAnswer}`,
    extraTags: [T.toLowerCase(), clean.toLowerCase().slice(0, 90)],
  };
}

function checklistFor(req: StudioRequest, fullCoverage: boolean): string[] {
  const format = FORMATS[req.format];
  const notes: string[] = [];
  if (req.language !== "English" && req.language !== "Hinglish" && !LANG_PACKS[req.language]) {
    notes.push(`Draft mode doesn't write ${req.language} yet. Connect AI to get this script in ${req.language}.`);
  }
  if (!fullCoverage) {
    notes.push("This draft covers about 3 minutes. For a longer video, add a real example to each section, or connect AI for a full-length script.");
  }
  const common = [
    "Fill every [bracket] with a real name or exact number, and check each one against your source",
    "Record the first line as the exact question. No intro before it.",
  ];
  if (format.platform === "youtube") {
    return [
      ...notes,
      ...common,
      "Upload a corrected caption file (.srt) so names and numbers are transcribed correctly. The transcript is what gets indexed.",
      "Use title option 1 (the exact question) unless you're testing titles",
      format.hasChapters ? "Paste the description with chapters (first one at 0:00)" : "Paste the description. The first two lines carry the answer.",
      "Add the tags and set the video language and location",
      "Pin the FAQ comment",
      "Add the video to a playlist named after the topic, and add an end screen to the next related question",
    ];
  }
  return [
    ...notes,
    ...common,
    "Show the question as on-screen text in the first 2 seconds",
    "Turn on captions and fix any misheard names or numbers",
    "Paste the caption. The first line is the question or the answer.",
    format.platform === "instagram" ? "Add alt text (Advanced settings) that restates the question and answer" : "Add the location tag if your answer is local",
    "Pin a comment with the FAQ",
    "Reply to the first comments with one-sentence answers",
  ];
}

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

export function buildDemoPack(req: StudioRequest): ContentPack {
  const format = FORMATS[req.format];
  const reel = format.ruleSet === "reel";
  const year = new Date().getFullYear();
  const brand = req.brand.trim() || "[Your Brand]";
  const site = req.website.trim() ? spokenDomain(req.website) : "[yourbrand dot com]";
  const loc = req.location.trim();
  const hinglish = req.language === "Hinglish";
  const pack = LANG_PACKS[req.language];
  const d = pack
    ? packDraft(req, year, brand, pack)
    : hinglish
      ? hinglishDraft(req, year, brand, site)
      : englishDraft(req, year, brand, site);

  const beats: Beat[] = [
    { rule: "question", label: "The question", say: d.question, onScreen: d.question, chapterTitle: "" },
    { rule: "bluf", label: "The BLUF answer", say: d.bluf, onScreen: "Short answer: [key number]", chapterTitle: "" },
  ];

  let fullCoverage = true;
  if (!reel) {
    beats.push({ rule: "credibility", label: "The credibility line", say: d.credibility, onScreen: "[Your credential in 5 words]", chapterTitle: "" });
    const faqBeat: Beat = { rule: "faq", label: "Rapid FAQ", say: d.faqSay, onScreen: "Quick FAQ", chapterTitle: "" };
    const recapWords = words(d.recap) + words(d.faqSay) + beats.reduce((n, b) => n + words(b.say), 0);
    const target = req.duration * WORDS_PER_SECOND;
    const avgSection = d.sections.reduce((n, s) => n + words(s.say), 0) / d.sections.length;
    const count = Math.max(2, Math.min(d.sections.length, Math.round((target - recapWords) / avgSection)));
    beats.push(...d.sections.slice(0, count));
    beats.push(faqBeat);
    fullCoverage = target - recapWords <= count * avgSection * 1.25;
  } else if (req.duration >= 45) {
    beats.push({ rule: "section", label: "One real number", say: d.reelNumber, onScreen: "[Number] · Source: [name]", chapterTitle: "" });
  }

  beats.push({
    rule: "recap",
    label: "Recap and brand",
    say: d.recap,
    onScreen: `${req.brand.trim() || "[Your Brand]"} · ${req.website.trim() || "[yourbrand.com]"}`,
    chapterTitle: "",
  });

  const tags = format.hasTags
    ? Array.from(
        new Set(
          [
            d.question.replace(/\?$/, "").toLowerCase(),
            ...d.extraTags,
            d.core,
            loc ? `${d.core} ${loc.toLowerCase()}` : "",
            `${d.core} ${year}`,
            `${d.core} explained`,
            `${d.core} tips`,
          ]
            .map((t) => t.trim())
            .filter((t) => t && t.length <= 100),
        ),
      ).slice(0, 15)
    : [];

  const hashtags = [hashtagify(d.core), loc ? hashtagify(`${d.core} ${loc}`) : hashtagify(`${d.core} tips`), loc ? hashtagify(loc) : "", pack ? pack.hashtag : hinglish ? "#hindi" : "#explained"]
    .filter((h, i, arr) => h && arr.indexOf(h) === i)
    .slice(0, format.platform === "x" ? 2 : 4);

  const repurpose = req.repurpose
    .filter((id) => id !== req.format)
    .map((id) => ({
      platform: FORMATS[id].label,
      hook: d.question,
      caption: `${d.repurposeCaption}\n\n${brand}${req.website ? ` · ${req.website}` : ""}`,
      hashtags: hashtags.slice(0, FORMATS[id].platform === "x" ? 2 : 4),
    }));

  return {
    strategy: {
      primaryQuestion: d.question,
      searchIntent: "Informational: people want a direct answer they can act on right away.",
      audience: loc ? `People in ${loc} searching this exact question` : "People asking this exact question on YouTube, Google and AI assistants",
      angle: "[What you know, tested or saw first-hand that generic answers miss]",
      whyEvergreen: "People ask this every month. Update the numbers once a year and the video keeps working.",
    },
    relatedQuestions: d.related,
    entities: loc ? [loc] : [],
    beats,
    facts: [
      {
        claim: "[Your key number, e.g. a price, a time or a count]",
        spokenAs: "[how you say it out loud]",
        source: "[official page, law, report or your own data]",
        status: "verify-before-recording",
      },
    ],
    titles: d.titles,
    descriptionOpening: d.descriptionOpening,
    descriptionBody: d.descriptionBody,
    faq: d.faq,
    tags,
    hashtags,
    thumbnailText: d.thumbnail,
    pinnedComment: d.pinned,
    viralLevers: [
      { lever: "Answer on screen in 5 seconds", how: "Show the key number as big text the moment you say “Short answer”. Viewers who get the answer early stay, and the clip is easy to share." },
      {
        lever: loc ? `Make it about ${loc}` : "Add a local twist",
        how: loc
          ? `Use real ${loc} prices, places and examples. Local answers get cited for “${d.core} in ${loc}” searches that national channels ignore.`
          : "Use real local prices, places or examples. Local answers win searches that big channels ignore.",
      },
      { lever: "Comparison table", how: "Put Option A vs Option B in a simple on-screen table. Screenshots of tables get saved and shared." },
      { lever: "Myth vs fact", how: "Open one section with the most common myth, then the sourced fact that breaks it." },
      { lever: "Series hook", how: `End by naming the next question (“${d.related[1]}”) and make that the next video. Each one feeds the other.` },
      { lever: "Proof shot", how: "Show the real screen, document or receipt while you name it. Real visuals make the specifics believable." },
    ],
    repurpose,
    checklist: checklistFor(req, fullCoverage),
  };
}
