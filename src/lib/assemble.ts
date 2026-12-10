/**
 * Turns a ContentPack into publish-ready pieces: timed beats, YouTube
 * chapters, the full description/caption, and a Markdown export.
 * Timing is computed here (not by the AI) from spoken word counts.
 */
import { FORMATS, type FormatId } from "./platforms";
import type { Beat, ContentPack, StudioRequest } from "./schema";
import { bareDomain, secondsFor, spokenDomain, timestamp, truncate } from "./text";

export interface TimedBeat extends Beat {
  start: number;
  end: number;
}

export function timeBeats(beats: Beat[]): TimedBeat[] {
  let t = 0;
  return beats.map((b) => {
    const start = t;
    t += secondsFor(b.say);
    return { ...b, start, end: t };
  });
}

export function scriptText(beats: Beat[]): string {
  return beats.map((b) => b.say.trim()).join("\n\n");
}

export interface Chapter {
  start: number;
  title: string;
}

/**
 * YouTube chapters: first at 0:00, at least three, each at least 10 s.
 * Returns [] when the script can't produce valid chapters.
 */
export function buildChapters(beats: TimedBeat[], primaryQuestion: string): Chapter[] {
  if (beats.length === 0) return [];
  const raw: Chapter[] = [{ start: 0, title: truncate(primaryQuestion.replace(/\?$/, ""), 60) || "The short answer" }];
  for (const b of beats) {
    if (b.rule === "section" && b.chapterTitle.trim()) raw.push({ start: b.start, title: b.chapterTitle.trim() });
    if (b.rule === "faq") raw.push({ start: b.start, title: "Quick FAQ" });
  }
  const total = beats[beats.length - 1].end;
  const merged: Chapter[] = [];
  for (const c of raw) {
    const prev = merged[merged.length - 1];
    if (prev && c.start - prev.start < 10) continue;
    merged.push(c);
  }
  const last = merged[merged.length - 1];
  if (last && total - last.start < 10) merged.pop();
  return merged.length >= 3 ? merged : [];
}

export function chaptersText(chapters: Chapter[]): string {
  return chapters.map((c) => `${timestamp(c.start)} ${c.title}`).join("\n");
}

export function normaliseHashtag(tag: string): string {
  const t = tag.trim().replace(/\s+/g, "");
  if (!t) return "";
  return t.startsWith("#") ? t : `#${t}`;
}

export function assembleDescription(pack: ContentPack, req: Pick<StudioRequest, "format" | "brand" | "website">): string {
  const format = FORMATS[req.format];
  const parts: string[] = [pack.descriptionOpening.trim()];
  if (pack.descriptionBody.trim()) parts.push(pack.descriptionBody.trim());

  if (format.hasChapters) {
    const chapters = buildChapters(timeBeats(pack.beats), pack.strategy.primaryQuestion);
    if (chapters.length) parts.push(`Chapters\n${chaptersText(chapters)}`);
  }

  if (pack.faq.length && format.platform !== "x") {
    const faq = pack.faq.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join("\n\n");
    parts.push(`FAQ\n${faq}`);
  }

  const brandLine = [req.brand?.trim(), req.website?.trim() ? bareDomain(req.website) : ""].filter(Boolean).join(" · ");
  if (brandLine) parts.push(brandLine);

  const tags = pack.hashtags.map(normaliseHashtag).filter(Boolean);
  if (tags.length) parts.push(tags.slice(0, format.platform === "x" ? 2 : 5).join(" "));

  return parts.join("\n\n");
}

export function tagsText(tags: string[]): string {
  return tags.map((t) => t.trim()).filter(Boolean).join(", ");
}

export function tagsLength(tags: string[]): number {
  return tagsText(tags).length;
}

export function packToMarkdown(pack: ContentPack, req: StudioRequest): string {
  const format = FORMATS[req.format as FormatId];
  const timed = timeBeats(pack.beats);
  const lines: string[] = [];
  lines.push(`# ${pack.strategy.primaryQuestion}`);
  lines.push("");
  lines.push(`Format: ${format.label} · Target ${req.duration}s · Language: ${req.language}`);
  lines.push(`Idea: ${req.idea}`);
  lines.push("");
  lines.push("## Strategy");
  lines.push(`- Search intent: ${pack.strategy.searchIntent}`);
  lines.push(`- Audience: ${pack.strategy.audience}`);
  lines.push(`- Angle: ${pack.strategy.angle}`);
  lines.push(`- Why it's evergreen: ${pack.strategy.whyEvergreen}`);
  lines.push("");
  lines.push("## Script");
  for (const b of timed) {
    lines.push(`**${timestamp(b.start)}–${timestamp(b.end)} · ${b.label}**`);
    lines.push("");
    lines.push(b.say);
    if (b.onScreen) lines.push(`> On screen: ${b.onScreen}`);
    lines.push("");
  }
  if (pack.facts.length) {
    lines.push("## Fact sheet (check before recording)");
    for (const f of pack.facts) lines.push(`- ${f.claim}. Source: ${f.source} (${f.status.replace(/-/g, " ")})`);
    lines.push("");
  }
  if (format.hasTitle) {
    lines.push("## Titles");
    pack.titles.forEach((t, i) => lines.push(`${i + 1}. ${t.text} (${t.angle})`));
    lines.push("");
  }
  lines.push(`## ${format.textLabel}`);
  lines.push("");
  lines.push(assembleDescription(pack, req));
  lines.push("");
  if (format.hasTags && pack.tags.length) {
    lines.push("## Tags");
    lines.push(tagsText(pack.tags));
    lines.push("");
  }
  lines.push("## Hashtags");
  lines.push(pack.hashtags.map(normaliseHashtag).join(" "));
  lines.push("");
  lines.push("## Thumbnail / cover text");
  pack.thumbnailText.forEach((t) => lines.push(`- ${t}`));
  lines.push("");
  lines.push("## Pinned comment");
  lines.push(pack.pinnedComment);
  lines.push("");
  if (pack.viralLevers.length) {
    lines.push("## Ideas to make it stand out");
    pack.viralLevers.forEach((v) => lines.push(`- **${v.lever}**: ${v.how}`));
    lines.push("");
  }
  if (pack.repurpose.length) {
    lines.push("## Repurpose");
    for (const r of pack.repurpose) {
      lines.push(`### ${r.platform}`);
      lines.push(`Hook: ${r.hook}`);
      lines.push("");
      lines.push(r.caption);
      lines.push(r.hashtags.map(normaliseHashtag).join(" "));
      lines.push("");
    }
  }
  lines.push("## Publishing checklist");
  pack.checklist.forEach((c) => lines.push(`- [ ] ${c}`));
  lines.push("");
  lines.push("## Follow-up questions (next videos)");
  pack.relatedQuestions.forEach((q) => lines.push(`- ${q}`));
  lines.push("");
  if (req.brand || req.website) {
    lines.push(`_Say it out loud: ${[req.brand, req.website ? spokenDomain(req.website) : ""].filter(Boolean).join(", ")}_`);
  }
  lines.push("");
  lines.push("_Made with Quotable_");
  return lines.join("\n");
}
