import { describe, expect, it } from "vitest";
import { applyFieldValue, youtubeApplyPayload } from "@/lib/audit/apply";
import { runAudit, scoreAudit } from "@/lib/audit/rules";
import { buildSampleSnapshot } from "@/lib/audit/sample";
import { buildDemoPack, hinglishParts, ideaToQuestion, phrasesFor } from "@/lib/demo";
import { scriptLanguage } from "@/lib/text";
import { buildDemoFix } from "@/lib/demo-fix";
import { lintScript } from "@/lib/lint";
import { ContentPackSchema, FixRequestSchema, StudioRequestSchema } from "@/lib/schema";
import { scriptText } from "@/lib/assemble";

const NOW = new Date("2026-12-10T10:00:00Z");

describe("channel audit", () => {
  const sample = buildSampleSnapshot(NOW);
  const audit = runAudit(sample);

  it("finds the sample channel's mistakes", () => {
    const keys = new Set(audit.issues.map((i) => i.ruleKey));
    for (const k of ["channel-description", "channel-keywords", "channel-country", "video-captions", "video-title-query", "video-description", "video-hashtags"]) {
      expect(keys.has(k), k).toBe(true);
    }
    // The well-made video should not be flagged for title or description.
    expect(audit.issues.some((i) => i.id === "video-title-query:s2")).toBe(false);
    expect(audit.issues.some((i) => i.id === "video-description:s2")).toBe(false);
  });

  it("sorts issues by severity", () => {
    const order = ["critical", "high", "medium", "low"];
    const ranks = audit.issues.map((i) => order.indexOf(i.severity));
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
  });

  it("raises the score when a fix is saved", () => {
    const before = scoreAudit(audit.rules, audit.issues).overall;
    const issue = audit.issues.find((i) => i.id === "channel-description")!;
    const fixed = applyFieldValue(
      sample,
      issue,
      "Chai & Charts explains personal finance for young earners in India: SIPs, emergency funds, tax and first investments. Every video starts with the question and the short answer, with sources from SEBI, AMFI and RBI. New videos every Sunday. chaiandcharts.in",
    );
    const after = runAudit(fixed);
    expect(after.issues.some((i) => i.id === "channel-description")).toBe(false);
    expect(after.issues.some((i) => i.id === "channel-website")).toBe(false);
    expect(scoreAudit(after.rules, after.issues).overall).toBeGreaterThan(before);
  });

  it("builds YouTube API payloads only for writable fields", () => {
    const title = audit.issues.find((i) => i.field === "videoTitle")!;
    expect(youtubeApplyPayload(title, "How much should you invest in a SIP?")).toMatchObject({ target: "video", title: "How much should you invest in a SIP?" });
    const captions = audit.issues.find((i) => i.field === "captions")!;
    expect(youtubeApplyPayload(captions, "x")).toBeNull();
  });

  it("audits non-YouTube profiles", () => {
    const r = runAudit({
      platform: "instagram",
      source: "manual",
      url: "",
      name: "riya",
      description: "hi",
      fetchedAt: NOW.toISOString(),
      posts: [{ id: "p1", title: "", description: "Love this ✨ #a #b #c #d #e #f #g #h #i #j #k #l", tags: [] }],
    });
    const keys = new Set(r.issues.map((i) => i.ruleKey));
    expect(keys.has("profile-bio")).toBe(true);
    expect(keys.has("profile-link")).toBe(true);
    expect(keys.has("caption-first-line")).toBe(true);
    expect(keys.has("caption-hashtags")).toBe(true);
  });
});

describe("demo mode", () => {
  it("turns ideas into questions", () => {
    expect(ideaToQuestion("how to start a cloud kitchen")).toBe("How do you start a cloud kitchen?");
    expect(ideaToQuestion("best budget phone under 20000", "India")).toBe("What is the best budget phone under 20000 in India?");
    expect(ideaToQuestion("Is a SIP better than an FD?")).toBe("Is a SIP better than an FD?");
    expect(ideaToQuestion("Start a bakery in Mumbai")).toBe("How do you start a bakery in Mumbai?");
  });

  it("phrases follow-up questions naturally", () => {
    const verb = phrasesFor("How do you start a cloud kitchen in Pune?", "Pune", 2026);
    expect(verb.core).toBe("cloud kitchen");
    expect(verb.cost).toBe("How much does it cost to start a cloud kitchen in Pune?");
    const noun = phrasesFor("What is the best budget phone under ₹20,000?", "", 2026);
    expect(noun.verb).toBe(false);
    expect(noun.core).toBe("budget phone");
    expect(noun.cost).toBe("Budget phone: how much does it cost?");
  });

  it("builds a schema-valid pack that follows the beat order", () => {
    const req = StudioRequestSchema.parse({ idea: "how to start a cloud kitchen in Pune", format: "youtube-video", duration: 180, brand: "Quotable", website: "quotable.in", repurpose: ["instagram-reel"] });
    const pack = buildDemoPack(req);
    expect(ContentPackSchema.safeParse(pack).success).toBe(true);
    expect(pack.beats[0].rule).toBe("question");
    expect(pack.beats[1].rule).toBe("bluf");
    expect(pack.beats.at(-1)?.rule).toBe("recap");
    expect(pack.repurpose).toHaveLength(1);
    const report = lintScript({ script: scriptText(pack.beats), ruleSet: "long", brand: "Quotable", website: "quotable.in" });
    expect(report.checks.find((c) => c.id === "rule-1")?.status).toBe("pass");
    expect(report.checks.find((c) => c.id === "rule-8")?.status).not.toBe("fail");
  });

  it("turns ideas into natural Hinglish search questions", () => {
    expect(hinglishParts("how to start a cloud kitchen in Pune").question).toBe("Pune mein cloud kitchen kaise start karein?");
    expect(hinglishParts("Start a bakery in Mumbai").question).toBe("Mumbai mein bakery kaise start karein?");
    expect(hinglishParts("how to get your first 1,000 YouTube subscribers").question).toBe("Apne first 1,000 YouTube subscribers kaise paayein?");
    expect(hinglishParts("best budget phone under ₹20,000").question).toBe("Best budget phone under ₹20,000 kaunsa hai?");
    const own = hinglishParts("SIP mein har mahine kitna invest karna chahiye");
    expect(own.question).toBe("SIP mein har mahine kitna invest karna chahiye?");
    expect(own.core).toBe("SIP");
  });

  it("writes a full-length Hinglish draft that follows the rules", () => {
    const req = StudioRequestSchema.parse({
      idea: "how to start a cloud kitchen in Pune",
      format: "youtube-video",
      duration: 90,
      language: "Hinglish",
      brand: "Quotable",
      website: "quotable.in",
    });
    const pack = buildDemoPack(req);
    expect(ContentPackSchema.safeParse(pack).success).toBe(true);
    const order = pack.beats.map((b) => b.rule);
    expect(order.slice(0, 3)).toEqual(["question", "bluf", "credibility"]);
    expect(order.slice(-2)).toEqual(["faq", "recap"]);
    expect(order.filter((r) => r === "section").length).toBeGreaterThanOrEqual(2);
    expect(pack.beats[0].say).toBe("Pune mein cloud kitchen kaise start karein?");
    expect(pack.beats.at(-1)?.say).toContain("Pune mein cloud kitchen start karne ka tareeka");
    const script = scriptText(pack.beats);
    expect(scriptLanguage(script)).toBe("hinglish");
    const words = script.split(/\s+/).length;
    expect(words).toBeGreaterThan(90 * 2.5 * 0.8);
    expect(words).toBeLessThan(90 * 2.5 * 1.4);
    const report = lintScript({ script, ruleSet: "long", brand: "Quotable", website: "quotable.in", targetQuestion: pack.strategy.primaryQuestion });
    for (const id of ["rule-1", "rule-3", "rule-4", "rule-6", "rule-7", "rule-8"]) {
      expect(report.checks.find((c) => c.id === id)?.status, id).toBe("pass");
    }
  });

  it("fills longer durations with more sections", () => {
    const short = buildDemoPack(StudioRequestSchema.parse({ idea: "how to start a cloud kitchen", format: "youtube-video", duration: 90 }));
    const long = buildDemoPack(StudioRequestSchema.parse({ idea: "how to start a cloud kitchen", format: "youtube-video", duration: 180 }));
    const count = (p: typeof short) => p.beats.filter((b) => b.rule === "section").length;
    expect(count(long)).toBeGreaterThan(count(short));
    const words = scriptText(long.beats).split(/\s+/).length;
    expect(words).toBeGreaterThan(180 * 2.5 * 0.8);
  });

  it("detects the script language", () => {
    expect(scriptLanguage("How do you start a cloud kitchen? Short answer: it takes 3 months.")).toBe("english");
    expect(scriptLanguage("Cloud kitchen kaise start karein? Seedha jawab: yeh teen mahine mein ho jaata hai aur kharcha kam hai.")).toBe("hinglish");
    expect(scriptLanguage("क्लाउड किचन कैसे शुरू करें?")).toBe("hindi");
  });

  it("template fixes reply in Hinglish for Hinglish scripts", () => {
    const fix = buildDemoFix(
      FixRequestSchema.parse({ kind: "script", problem: "", current: "Namaste doston! SIP kaise start karein? Yeh bahut aasaan hai aur aap bhi kar sakte hain.", context: { ruleNo: 3 } }),
    );
    expect(fix.value).toContain("Full disclosure: maine");
  });

  it("writes the draft in every picker language, not English", () => {
    const english = buildDemoPack(StudioRequestSchema.parse({ idea: "how to start a cloud kitchen in Pune", format: "youtube-video", duration: 90 }));
    const englishBluf = english.beats[1].say;
    for (const language of ["Hindi", "Spanish", "Portuguese", "French", "German", "Indonesian", "Arabic", "Bengali", "Tamil", "Marathi"]) {
      const pack = buildDemoPack(
        StudioRequestSchema.parse({ idea: "how to start a cloud kitchen in Pune", format: "youtube-video", duration: 90, language, brand: "Quotable", website: "quotable.in" }),
      );
      expect(ContentPackSchema.safeParse(pack).success, language).toBe(true);
      expect(pack.beats[1].say, language).not.toBe(englishBluf);
      expect(pack.beats.at(-1)?.say, language).toContain("Quotable");
      expect(pack.checklist.join(" "), language).not.toMatch(/doesn't write/);
    }
    const hindi = buildDemoPack(StudioRequestSchema.parse({ idea: "how to start a cloud kitchen in Pune", format: "youtube-video", duration: 90, language: "Hindi", website: "quotable.in" }));
    expect(hindi.beats[0].say).toBe("Pune में cloud kitchen कैसे शुरू करें?");
    expect(hindi.beats.at(-1)?.say).toContain("quotable डॉट in");
    const spanish = buildDemoPack(StudioRequestSchema.parse({ idea: "cómo abrir una cocina fantasma en Madrid", format: "instagram-reel", duration: 45, language: "Spanish" }));
    expect(spanish.beats[0].say).toBe("Cómo abrir una cocina fantasma en Madrid: ¿qué necesitas saber?");
  });

  it("uses the reel rule set for short-form", () => {
    const req = StudioRequestSchema.parse({ idea: "SIP vs FD", format: "instagram-reel", duration: 30 });
    const pack = buildDemoPack(req);
    expect(pack.beats.map((b) => b.rule)).toEqual(["question", "bluf", "recap"]);
  });

  it("template-fixes a script rule in place", () => {
    const req = FixRequestSchema.parse({
      kind: "script",
      problem: "No recap",
      current: "Is it worth it?\n\nShort answer: yes, 3 reasons.",
      context: { ruleNo: 8, brand: "Quotable", website: "quotable.in" },
    });
    const fix = buildDemoFix(req);
    expect(fix.value).toContain("quotable dot in");
    expect(fix.value.startsWith("Is it worth it?")).toBe(true);
  });

  it("template fixes for rules 1 and 2 remove the greeting and filler", () => {
    const script = "Hey guys, welcome back! In this video we will talk about SIPs.\n\nSIPs are great.";
    const r1 = buildDemoFix(FixRequestSchema.parse({ kind: "script", problem: "", current: script, context: { ruleNo: 1, targetQuestion: "How much should you put in a SIP?" } }));
    expect(r1.value.startsWith("How much should you put in a SIP?")).toBe(true);
    expect(r1.value).not.toMatch(/hey guys/i);
    const r2 = buildDemoFix(FixRequestSchema.parse({ kind: "script", problem: "", current: r1.value, context: { ruleNo: 2 } }));
    expect(r2.value).not.toMatch(/in this video/i);
    expect(r2.value.split("\n\n")[1]).toMatch(/^Short answer:/);
  });
});
