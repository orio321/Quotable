import { describe, expect, it } from "vitest";
import { lintScript } from "@/lib/lint";

const GOOD = `How do you add chapters to a YouTube video?

Short answer: add three or more timestamps to the description, start the first one at zero, and keep every chapter at least ten seconds long.

I've set up chapters on 140 videos on this channel, so this is what actually works.

So what breaks chapters? Three things. One: the first timestamp isn't zero. Two: you have fewer than three timestamps. Three: a chapter is shorter than ten seconds.

Where do you add them? In YouTube Studio, open the video, then paste the timestamps into the description box. According to YouTube's own Help Center, chapters need at least three timestamps.

Can YouTube make chapters for you? Yes, turn on automatic chapters in YouTube Studio. Do chapters show on Google? They can, as key moments in search.

That's YouTube chapters: three timestamps, start at zero, ten seconds each. I'm Chai & Charts, and the checklist is at chaiandcharts dot in. Chai & Charts.`;

const BAD = `Hey guys, welcome back to the channel! In this video we will talk about SIPs.

So a lot of people ask me this. It really depends, and this rule is not always right.

Like, share and subscribe!`;

const status = (r: ReturnType<typeof lintScript>, id: string) => r.checks.find((c) => c.id === id)?.status;

describe("lintScript", () => {
  it("passes a script that follows all 8 rules", () => {
    const r = lintScript({
      script: GOOD,
      ruleSet: "long",
      brand: "Chai & Charts",
      website: "chaiandcharts.in",
      targetQuestion: "How do you add chapters to a YouTube video?",
    });
    for (let i = 1; i <= 8; i++) expect(status(r, `rule-${i}`), `rule ${i}`).toBe("pass");
    expect(r.score).toBeGreaterThanOrEqual(90);
    expect(r.passed).toBe(8);
  });

  it("flags the classic mistakes", () => {
    const r = lintScript({ script: BAD, ruleSet: "long", brand: "Chai & Charts" });
    expect(status(r, "rule-1")).toBe("fail"); // greeting, no question first
    expect(status(r, "rule-2")).toBe("fail"); // "in this video we will"
    expect(status(r, "rule-6")).toBe("fail"); // no source
    expect(status(r, "rule-8")).toBe("fail"); // brand never said at the end
    const r5 = r.checks.find((c) => c.id === "rule-5")!;
    expect(r5.status).not.toBe("pass");
    expect(r5.evidence).toContain("a lot of");
    expect(r.score).toBeLessThan(30);
  });

  it("only applies rules 1, 2, 5 and 8 to reels", () => {
    const r = lintScript({ script: "Is a SIP better than an FD? Short answer: over 10 years, yes.", ruleSet: "reel" });
    expect(r.applicable).toBe(4);
    expect(status(r, "rule-3")).toBe("skip");
    expect(status(r, "rule-4")).toBe("skip");
    expect(status(r, "rule-6")).toBe("skip");
    expect(status(r, "rule-7")).toBe("skip");
  });

  it("warns when the opening question doesn't match the target query", () => {
    const r = lintScript({ script: "Why do cats purr? Short answer: 25 reasons.", ruleSet: "reel", targetQuestion: "How much does a SIP return in India?" });
    expect(status(r, "rule-1")).toBe("warn");
  });

  it("detects keyword stuffing", () => {
    const stuffed = `What is the best SIP plan? ${"The best SIP plan is the best SIP plan. ".repeat(8)}`;
    const r = lintScript({ script: stuffed, ruleSet: "reel" });
    expect(status(r, "global-stuffing")).toBe("warn");
  });

  it("scores a Hinglish script fairly (passes all 8 rules)", () => {
    const hinglish = `Pune mein cloud kitchen kaise start karein?

Short answer: shuruaat ke liye lagbhag paanch lakh rupaye aur teen mahine ka plan rakhiye.

Full disclosure: maine Pune mein do saal tak ek cloud kitchen chalaya hai.

Sabse pehle kya chahiye? Teen cheezein. Pehli: FSSAI license. Doosri: ek chhota commercial kitchen. Teesri: Swiggy aur Zomato par listing.

Kharcha kitna aata hai? Kitchen setup mein lagbhag do lakh rupaye lagte hain. FSSAI ki website ke mutabik basic registration ki fees sau rupaye saal ki hai.

FSSAI license zaroori hai kya? Haan, bina license ke Swiggy listing nahi hogi. Kitna time lagta hai? Lagbhag teen se chaar hafte.

Toh yeh tha Pune mein cloud kitchen start karne ka tareeka: teen cheezein, sahi budget aur FSSAI license. Main Quotable se hoon, aur poori checklist quotable dot in pe hai. Quotable.`;
    const r = lintScript({
      script: hinglish,
      ruleSet: "long",
      brand: "Quotable",
      website: "quotable.in",
      targetQuestion: "Pune mein cloud kitchen kaise start karein?",
    });
    for (let i = 1; i <= 8; i++) expect(status(r, `rule-${i}`), `rule ${i}`).toBe("pass");
    expect(status(r, "global-stuffing")).toBe("pass");
  });

  it("flags Hinglish filler and greetings", () => {
    const r = lintScript({ script: "Namaste doston! Aaj ki video mein hum SIP ke baare mein baat karenge. Bahut saare log puchte hain.", ruleSet: "long" });
    expect(status(r, "rule-1")).toBe("fail");
    expect(status(r, "rule-2")).toBe("fail");
    expect(r.checks.find((c) => c.id === "rule-5")?.evidence).toContain("bahut saare log");
  });

  it("reads Hindi (Devanagari) numbers and sentences", () => {
    const r = lintScript({ script: "पुणे में क्लाउड किचन कैसे शुरू करें? सीधा जवाब: लगभग पाँच लाख रुपये और तीन महीने लगते हैं।", ruleSet: "reel" });
    expect(status(r, "rule-1")).toBe("pass");
    expect(status(r, "rule-2")).toBe("pass");
  });

  it("returns an empty report for an empty script", () => {
    const r = lintScript({ script: "", ruleSet: "long" });
    expect(r.score).toBe(0);
    expect(r.words).toBe(0);
  });
});
