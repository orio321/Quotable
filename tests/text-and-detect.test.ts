import { describe, expect, it } from "vitest";
import { buildChapters, timeBeats } from "@/lib/assemble";
import { detectProfile } from "@/lib/audit/detect";
import { numbersIn, parseIsoDuration, spokenDomain, timestamp } from "@/lib/text";

describe("text helpers", () => {
  it("speaks a domain out loud", () => {
    expect(spokenDomain("versatile.club")).toBe("versatile dot club");
    expect(spokenDomain("https://www.my-site.co.in/path")).toBe("my site dot co dot in");
    expect(spokenDomain("")).toBe("");
  });

  it("finds spoken and written numbers but not list markers", () => {
    expect(numbersIn("a hundred and forty-nine dollars").length).toBeGreaterThan(0);
    expect(numbersIn("₹500 a month, 12%").length).toBeGreaterThanOrEqual(2);
    expect(numbersIn("One: price. Two: speed.")).toEqual([]);
    expect(numbersIn("no one knows")).toEqual([]);
  });

  it("formats timestamps", () => {
    expect(timestamp(0)).toBe("0:00");
    expect(timestamp(75)).toBe("1:15");
    expect(timestamp(3725)).toBe("1:02:05");
  });

  it("parses ISO 8601 durations", () => {
    expect(parseIsoDuration("PT1M30S")).toBe(90);
    expect(parseIsoDuration("PT1H2M")).toBe(3720);
    expect(parseIsoDuration("P0D")).toBe(0);
  });
});

describe("detectProfile", () => {
  const yt = (input: string) => {
    const d = detectProfile(input);
    if ("error" in d) throw new Error(d.error);
    return d;
  };

  it("understands every YouTube link shape", () => {
    expect(yt("youtube.com/@chaiandcharts").youtube).toEqual({ kind: "handle", value: "@chaiandcharts" });
    expect(yt("@chaiandcharts").youtube).toEqual({ kind: "handle", value: "@chaiandcharts" });
    expect(yt("https://www.youtube.com/channel/UC123").youtube).toEqual({ kind: "id", value: "UC123" });
    expect(yt("https://youtu.be/abc123").youtube).toEqual({ kind: "video", value: "abc123" });
    expect(yt("https://www.youtube.com/watch?v=xyz&t=3").youtube).toEqual({ kind: "video", value: "xyz" });
    expect(yt("https://youtube.com/shorts/s1").youtube).toEqual({ kind: "video", value: "s1" });
    expect(yt("https://youtube.com/c/MyChannel").youtube).toEqual({ kind: "custom", value: "MyChannel" });
  });

  it("detects other platforms and handles", () => {
    expect(yt("instagram.com/riya.money")).toMatchObject({ platform: "instagram", handle: "@riya.money" });
    expect(yt("https://x.com/riya")).toMatchObject({ platform: "x", handle: "@riya" });
    expect(yt("https://www.tiktok.com/@riya")).toMatchObject({ platform: "tiktok", handle: "@riya" });
    expect(yt("https://www.linkedin.com/in/riya-sharma")).toMatchObject({ platform: "linkedin", handle: "riya-sharma" });
  });

  it("rejects unsupported links", () => {
    expect("error" in detectProfile("https://example.com/me")).toBe(true);
    expect("error" in detectProfile("")).toBe(true);
  });
});

describe("chapters", () => {
  it("builds valid YouTube chapters from section beats", () => {
    const say = (n: number) => Array.from({ length: n }, () => "word").join(" ");
    const timed = timeBeats([
      { rule: "question", label: "", say: say(10), onScreen: "", chapterTitle: "" },
      { rule: "bluf", label: "", say: say(30), onScreen: "", chapterTitle: "" },
      { rule: "section", label: "", say: say(60), onScreen: "", chapterTitle: "What breaks chapters?" },
      { rule: "section", label: "", say: say(60), onScreen: "", chapterTitle: "Where do you add them?" },
      { rule: "faq", label: "", say: say(40), onScreen: "", chapterTitle: "" },
      { rule: "recap", label: "", say: say(30), onScreen: "", chapterTitle: "" },
    ]);
    const ch = buildChapters(timed, "How do you add chapters?");
    expect(ch[0].start).toBe(0);
    expect(ch.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < ch.length; i++) expect(ch[i].start - ch[i - 1].start).toBeGreaterThanOrEqual(10);
  });

  it("returns no chapters when there aren't three valid ones", () => {
    const timed = timeBeats([
      { rule: "question", label: "", say: "Is it worth it?", onScreen: "", chapterTitle: "" },
      { rule: "bluf", label: "", say: "Short answer: yes.", onScreen: "", chapterTitle: "" },
    ]);
    expect(buildChapters(timed, "Is it worth it?")).toEqual([]);
  });
});
