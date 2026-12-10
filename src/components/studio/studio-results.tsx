"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Clapperboard,
  Clock,
  FileText,
  Hash,
  Image as ImageIcon,
  Lightbulb,
  ListChecks,
  MessageSquareQuote,
  Repeat2,
  ScanSearch,
  Target,
  TriangleExclamationPoint,
  Type,
} from "lucide-react";
import { CopyButton, DownloadButton, Segmented } from "@/components/client-ui";
import { PlatformGlyph } from "@/components/platform-icons";
import { Badge, Button, Card, ScoreRing, StatusIcon, cx } from "@/components/ui";
import { openAIDialog } from "@/lib/ai-key";
import { assembleDescription, normaliseHashtag, packToMarkdown, scriptText, tagsLength, tagsText, timeBeats } from "@/lib/assemble";
import { lintScript } from "@/lib/lint";
import { FORMATS } from "@/lib/platforms";
import type { BeatRule, ContentPack, StudioRequest } from "@/lib/schema";
import { queryOverlap, slugify, timestamp, wordCount } from "@/lib/text";

const BEAT_RULE: Record<BeatRule, { no: number; name: string }> = {
  question: { no: 1, name: "Question" },
  bluf: { no: 2, name: "BLUF answer" },
  credibility: { no: 3, name: "Credibility" },
  section: { no: 4, name: "Section" },
  faq: { no: 7, name: "Rapid FAQ" },
  recap: { no: 8, name: "Recap & brand" },
};

type StepId = "strategy" | "script" | "title" | "description" | "tags" | "thumbnail" | "standout" | "repurpose" | "checklist";

export function StudioResults({
  pack,
  req,
  mode,
  onOpenChecker,
  onRegenerate,
}: {
  pack: ContentPack;
  req: StudioRequest;
  mode: "ai" | "demo";
  onOpenChecker: (script: string) => void;
  onRegenerate: () => void;
}) {
  const format = FORMATS[req.format];
  const timed = useMemo(() => timeBeats(pack.beats), [pack.beats]);
  const script = useMemo(() => scriptText(pack.beats), [pack.beats]);
  const description = useMemo(() => assembleDescription(pack, req), [pack, req]);
  const report = useMemo(
    () =>
      lintScript({
        script,
        ruleSet: format.ruleSet,
        brand: req.brand,
        website: req.website,
        targetQuestion: pack.strategy.primaryQuestion,
      }),
    [script, format.ruleSet, req.brand, req.website, pack.strategy.primaryQuestion],
  );
  const total = timed.length ? timed[timed.length - 1].end : 0;
  const toVerify = pack.facts.filter((f) => f.status === "verify-before-recording").length;

  const steps: { id: StepId; label: string; icon: ReactNode; show: boolean }[] = [
    { id: "strategy", label: "Strategy", icon: <Target className="size-3.5" />, show: true },
    { id: "script", label: "Script", icon: <Clapperboard className="size-3.5" />, show: true },
    { id: "title", label: format.hasTitle ? "Title" : "Hook text", icon: <Type className="size-3.5" />, show: true },
    { id: "description", label: format.textLabel, icon: <FileText className="size-3.5" />, show: true },
    { id: "tags", label: format.hasTags ? "Tags" : "Hashtags", icon: <Hash className="size-3.5" />, show: true },
    { id: "thumbnail", label: "Thumbnail & pin", icon: <ImageIcon className="size-3.5" />, show: true },
    { id: "standout", label: "Stand out", icon: <Lightbulb className="size-3.5" />, show: pack.viralLevers.length > 0 },
    { id: "repurpose", label: "Repurpose", icon: <Repeat2 className="size-3.5" />, show: pack.repurpose.length > 0 },
    { id: "checklist", label: "Publish", icon: <ListChecks className="size-3.5" />, show: true },
  ];
  const visible = steps.filter((s) => s.show);
  const [step, setStep] = useState<StepId>("script");
  const idx = visible.findIndex((s) => s.id === step);
  const next = visible[idx + 1];
  const fileBase = slugify(pack.strategy.primaryQuestion) || "quotable-script";

  return (
    <div className="animate-fade-up space-y-4">
      {/* Summary */}
      <Card className="overflow-hidden">
        <div className="glow-brand-soft p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="ink">
              <PlatformGlyph platform={format.platform} className="size-3" />
              {format.label}
            </Badge>
            <Badge>
              <Clock className="size-3" />~{Math.round(total)}s · {wordCount(script)} words
            </Badge>
            <Badge>{req.language}</Badge>
            {mode === "demo" ? <Badge tone="warn">Draft mode</Badge> : <Badge tone="good">AI written</Badge>}
          </div>
          <p className="mt-4 text-[12px] font-medium tracking-wide text-subtle uppercase">The one query this video answers</p>
          <h2 className="mt-1 text-[24px] leading-tight font-medium tracking-[-0.02em] text-ink sm:text-[28px]">
            {pack.strategy.primaryQuestion}
          </h2>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <CopyButton text={packToMarkdown(pack, req)} label="Copy everything" variant="dark" />
            <DownloadButton filename={`${fileBase}.md`} text={packToMarkdown(pack, req)} label="Download .md" type="text/markdown" />
            <DownloadButton filename={`${fileBase}-transcript.txt`} text={script} label="Transcript .txt" />
            <Button size="sm" variant="ghost" onClick={() => onOpenChecker(script)}>
              <ScanSearch className="size-3.5" /> Edit in Script Checker
            </Button>
            <Button size="sm" variant="ghost" onClick={onRegenerate}>
              Regenerate
            </Button>
          </div>
        </div>

        {mode === "ai" ? (
          <div className="flex flex-col gap-5 border-t border-line p-5 sm:flex-row sm:items-center sm:p-6">
            <ScoreRing score={report.score} size={96} label="Rule score" />
            <div className="flex-1">
              <p className="text-[13px] font-medium text-ink">
                {report.passed} of {report.applicable} script rules pass
                <span className="font-normal text-muted"> · AEO {report.aeo} · GEO {report.geo}</span>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {report.checks
                  .filter((c) => c.ruleNo && c.status !== "skip")
                  .map((c) => (
                    <span
                      key={c.id}
                      title={c.detail}
                      className="inline-flex items-center gap-1 rounded-full border border-line bg-panel py-0.5 pr-2.5 pl-1 text-[12px] text-ink-soft"
                    >
                      <StatusIcon status={c.status} className="size-4" />
                      {c.ruleNo}. {c.name}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 border-t border-line bg-warn-soft/60 px-5 py-4 text-[13px] leading-relaxed text-ink-soft sm:flex-row sm:items-center sm:px-6">
            <p className="flex-1">
              <strong className="font-medium text-ink">Draft mode.</strong> A full-length script in the right order. Fill the
              [brackets] with your real answer, names and numbers. Connect AI and Studio writes every line for your idea.
            </p>
            <Button size="sm" variant="brand" onClick={openAIDialog} className="shrink-0">
              Connect AI
            </Button>
          </div>
        )}
      </Card>

      {/* Step nav */}
      <nav aria-label="Content pack steps" className="scroll-thin -mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        {visible.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            aria-current={s.id === step ? "step" : undefined}
            className={cx(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition",
              s.id === step ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-soft hover:border-line-strong hover:text-ink",
            )}
          >
            <span className={cx("grid size-4 place-items-center rounded-full text-[10px] tabular-nums", s.id === step ? "bg-white/20" : "bg-panel")}>
              {i + 1}
            </span>
            {s.label}
          </button>
        ))}
      </nav>

      <Card className="p-5 sm:p-6">
        {step === "strategy" && <StrategyStep pack={pack} />}
        {step === "script" && <ScriptStep pack={pack} timed={timed} script={script} toVerify={toVerify} />}
        {step === "title" && <TitleStep pack={pack} limit={format.hasTitle ? format.titleLimit : 0} />}
        {step === "description" && <DescriptionStep text={description} label={format.textLabel} />}
        {step === "tags" && <TagsStep pack={pack} hasTags={format.hasTags} />}
        {step === "thumbnail" && <ThumbnailStep pack={pack} />}
        {step === "standout" && <StandOutStep pack={pack} />}
        {step === "repurpose" && <RepurposeStep pack={pack} />}
        {step === "checklist" && <ChecklistStep pack={pack} />}

        {next ? (
          <div className="mt-6 flex justify-end border-t border-line pt-4">
            <Button variant="outline" size="sm" onClick={() => setStep(next.id)}>
              Next: {next.label} <ArrowRight className="size-3.5" />
            </Button>
          </div>
        ) : null}
      </Card>
    </div>
  );
}

function StepHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="text-[18px] font-medium tracking-[-0.01em] text-ink">{title}</h3>
        {sub ? <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-muted">{sub}</p> : null}
      </div>
      {action}
    </div>
  );
}

function StrategyStep({ pack }: { pack: ContentPack }) {
  const s = pack.strategy;
  const rows: [string, string][] = [
    ["Search intent", s.searchIntent],
    ["Who's searching", s.audience],
    ["Your angle", s.angle],
    ["Why it's evergreen", s.whyEvergreen],
  ];
  return (
    <div>
      <StepHeader title="Strategy" sub="One video answers one query. Here's the query, who asks it, and how this video wins the answer." />
      <dl className="grid gap-3 sm:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-line bg-panel p-4">
            <dt className="text-[12px] font-medium tracking-wide text-subtle uppercase">{k}</dt>
            <dd className="mt-1.5 text-[14px] leading-relaxed text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {pack.entities.length ? (
        <div className="mt-5">
          <p className="text-[13px] font-medium text-ink">Real names the script says (rule 5)</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {pack.entities.map((e) => (
              <Badge key={e}>{e}</Badge>
            ))}
          </div>
        </div>
      ) : null}
      {pack.relatedQuestions.length ? (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] font-medium text-ink">Your next videos: follow-up questions people ask AI</p>
            <CopyButton text={pack.relatedQuestions.join("\n")} variant="ghost" />
          </div>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {pack.relatedQuestions.map((q) => (
              <li key={q} className="rounded-xl border border-line px-3 py-2 text-[13.5px] text-ink-soft">
                {q}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function ScriptStep({
  pack,
  timed,
  script,
  toVerify,
}: {
  pack: ContentPack;
  timed: ReturnType<typeof timeBeats>;
  script: string;
  toVerify: number;
}) {
  const [view, setView] = useState<"full" | "timeline">("full");
  return (
    <div>
      <StepHeader
        title="Script"
        sub={
          view === "full"
            ? "The complete script, top to bottom. Read it as it is, or open the timeline to see each rule, timing and on-screen cue."
            : "Each beat with its rule, timing (150 words a minute) and what to show on screen."
        }
        action={<CopyButton text={script} label="Copy full script" variant="dark" />}
      />
      <div className="mb-4">
        <Segmented<"full" | "timeline">
          ariaLabel="Script view"
          value={view}
          onChange={setView}
          options={[
            { value: "full", label: "Full script" },
            { value: "timeline", label: "Timeline & cues" },
          ]}
        />
      </div>
      {view === "full" ? (
        <div className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
          {pack.beats.map((b, i) => (
            <p key={i} dir="auto" className="mb-4 text-[16px] leading-[1.75] text-ink last:mb-0">
              {b.say}
            </p>
          ))}
        </div>
      ) : (
      <ol className="space-y-2.5">
        {timed.map((b, i) => {
          const r = BEAT_RULE[b.rule];
          return (
            <li key={i} className="grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-[92px_1fr]">
              <div className="flex items-center gap-2 sm:block">
                <p className="font-mono text-[12px] text-muted tabular-nums">
                  {timestamp(b.start)}–{timestamp(b.end)}
                </p>
                <Badge tone={b.rule === "question" || b.rule === "bluf" ? "brand" : "neutral"} className="sm:mt-1.5">
                  Rule {r.no}
                </Badge>
              </div>
              <div>
                <p className="text-[12px] font-medium tracking-wide text-subtle uppercase">{b.label || r.name}</p>
                <p className="mt-1 text-[15px] leading-relaxed text-ink">{b.say}</p>
                {b.onScreen ? (
                  <p className="mt-2 flex items-start gap-1.5 text-[12.5px] text-muted">
                    <Clapperboard className="mt-0.5 size-3.5 shrink-0" /> {b.onScreen}
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      )}

      {pack.facts.length ? (
        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-[14px] font-medium text-ink">Fact sheet</h4>
            {toVerify ? (
              <Badge tone="warn">
                <TriangleExclamationPoint className="size-3" />
                {toVerify} to verify before recording
              </Badge>
            ) : (
              <Badge tone="good">All facts sourced</Badge>
            )}
          </div>
          <p className="mt-1 text-[12.5px] text-muted">Every number and source in the script. AI engines quote exact figures, so they have to be right.</p>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[560px] text-left text-[13px]">
              <thead className="bg-panel text-[12px] text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Claim</th>
                  <th className="px-3 py-2 font-medium">Said as</th>
                  <th className="px-3 py-2 font-medium">Source</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {pack.facts.map((f, i) => (
                  <tr key={i} className="border-t border-line align-top">
                    <td className="px-3 py-2.5 text-ink">{f.claim}</td>
                    <td className="px-3 py-2.5 text-ink-soft">{f.spokenAs}</td>
                    <td className="px-3 py-2.5 text-ink-soft">{f.source}</td>
                    <td className="px-3 py-2.5">
                      <Badge tone={f.status === "verify-before-recording" ? "warn" : f.status === "from-your-notes" ? "good" : "neutral"}>
                        {f.status === "verify-before-recording" ? "Verify" : f.status === "from-your-notes" ? "Your notes" : "Well established"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TitleStep({ pack, limit }: { pack: ContentPack; limit: number }) {
  const q = pack.strategy.primaryQuestion;
  return (
    <div>
      <StepHeader
        title={limit ? "Title options" : "Hook / cover text options"}
        sub="Option 1 is the exact question, the safest pick for search and AI answers. Use the others to A/B test."
      />
      <ul className="space-y-2">
        {pack.titles.map((t, i) => {
          const len = t.text.length;
          const overlap = queryOverlap(q, t.text);
          return (
            <li key={i} className="flex flex-col gap-3 rounded-2xl border border-line p-4 sm:flex-row sm:items-center">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-panel text-[12px] font-medium tabular-nums">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium text-ink">{t.text}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Badge>{t.angle}</Badge>
                  <Badge tone={len <= 60 ? "good" : len <= 70 ? "warn" : "bad"}>
                    {len} chars{limit ? ` / ${limit}` : ""}
                  </Badge>
                  <Badge tone={overlap >= 0.6 ? "good" : "warn"}>{Math.round(overlap * 100)}% query match</Badge>
                </div>
              </div>
              <CopyButton text={t.text} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DescriptionStep({ text, label }: { text: string; label: string }) {
  return (
    <div>
      <StepHeader
        title={label}
        sub="The first two lines are the question and the short answer: what search shows and AI engines quote. Chapters, FAQ and brand are added for you."
        action={<CopyButton text={text} label={`Copy ${label.toLowerCase()}`} variant="dark" />}
      />
      <pre className="rounded-2xl border border-line bg-panel p-4 font-sans text-[13.5px] leading-relaxed whitespace-pre-wrap text-ink">{text}</pre>
      <p className="mt-2 text-right text-[12px] text-muted tabular-nums">{text.length} characters</p>
    </div>
  );
}

function TagsStep({ pack, hasTags }: { pack: ContentPack; hasTags: boolean }) {
  const hashtags = pack.hashtags.map(normaliseHashtag).filter(Boolean);
  const tagLen = tagsLength(pack.tags);
  return (
    <div className="space-y-6">
      {hasTags && pack.tags.length ? (
        <div>
          <StepHeader
            title="Tags"
            sub="Exact query first, then variants, entities and local versions. Paste into the Tags field."
            action={<CopyButton text={tagsText(pack.tags)} label="Copy tags" variant="dark" />}
          />
          <div className="flex flex-wrap gap-1.5">
            {pack.tags.map((t, i) => (
              <Badge key={t} tone={i === 0 ? "brand" : "neutral"} className="text-[12.5px]">
                {t}
              </Badge>
            ))}
          </div>
          <p className={cx("mt-2 text-[12px] tabular-nums", tagLen > 500 ? "text-bad" : "text-muted")}>{tagLen} / 500 characters</p>
        </div>
      ) : null}
      <div>
        <StepHeader
          title="Hashtags"
          sub="A few specific ones. On YouTube the first three show above the title."
          action={<CopyButton text={hashtags.join(" ")} label="Copy hashtags" variant={hasTags ? "outline" : "dark"} />}
        />
        <div className="flex flex-wrap gap-1.5">
          {hashtags.map((h) => (
            <Badge key={h} tone="brand" className="text-[12.5px]">
              {h}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}

function ThumbnailStep({ pack }: { pack: ContentPack }) {
  return (
    <div className="space-y-6">
      <div>
        <StepHeader title="Thumbnail / cover text" sub="Four words or fewer, readable on a phone. Pair it with the title. Don't repeat it." />
        <div className="grid gap-2 sm:grid-cols-3">
          {pack.thumbnailText.map((t) => (
            <div key={t} className="group relative grid aspect-video place-items-center overflow-hidden rounded-2xl bg-ink p-4 text-center">
              <div className="glow-brand absolute inset-0 opacity-70" />
              <p className="relative text-[20px] leading-tight font-semibold tracking-tight text-white uppercase">{t}</p>
              <div className="absolute right-2 bottom-2 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                <CopyButton text={t} variant="soft" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <StepHeader
          title="Pinned comment"
          sub="Restates the answer and asks a real follow-up, so replies turn into FAQ material."
          action={<CopyButton text={pack.pinnedComment} label="Copy comment" />}
        />
        <div className="flex gap-3 rounded-2xl border border-line p-4">
          <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-brand-500" />
          <p className="text-[14px] leading-relaxed text-ink">{pack.pinnedComment}</p>
        </div>
      </div>
    </div>
  );
}

function StandOutStep({ pack }: { pack: ContentPack }) {
  return (
    <div>
      <StepHeader
        title="Make it stand out"
        sub="Ways to get more clicks, watch time and shares without breaking the evergreen rules."
      />
      <div className="grid gap-2.5 sm:grid-cols-2">
        {pack.viralLevers.map((v, i) => (
          <div key={i} className="rounded-2xl border border-line p-4">
            <p className="flex items-center gap-2 text-[14px] font-medium text-ink">
              <Lightbulb className="size-4 text-brand-500" /> {v.lever}
            </p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">{v.how}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function RepurposeStep({ pack }: { pack: ContentPack }) {
  return (
    <div>
      <StepHeader title="Repurpose" sub="The same answer, shaped for each platform: question, answer, one real number, brand." />
      <div className="space-y-2.5">
        {pack.repurpose.map((r, i) => {
          const tags = r.hashtags.map(normaliseHashtag).filter(Boolean).join(" ");
          const full = `${r.caption}${tags ? `\n\n${tags}` : ""}`;
          return (
            <div key={i} className="rounded-2xl border border-line p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[14px] font-medium text-ink">{r.platform}</p>
                <CopyButton text={full} />
              </div>
              <p className="mt-2 text-[13px] text-muted">
                Hook: <span className="text-ink">{r.hook}</span>
              </p>
              <pre className="mt-2 font-sans text-[13.5px] leading-relaxed whitespace-pre-wrap text-ink-soft">{full}</pre>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChecklistStep({ pack }: { pack: ContentPack }) {
  const [done, setDone] = useState<Set<number>>(new Set());
  return (
    <div>
      <StepHeader title="Publishing checklist" sub={`${done.size} of ${pack.checklist.length} done.`} />
      <ul className="space-y-1.5">
        {pack.checklist.map((c, i) => {
          const checked = done.has(i);
          return (
            <li key={i}>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-panel">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setDone((prev) => {
                      const n = new Set(prev);
                      if (n.has(i)) n.delete(i);
                      else n.add(i);
                      return n;
                    })
                  }
                  className="mt-0.5 size-4 accent-[#ff5a1f]"
                />
                <span className={cx("text-[14px] leading-relaxed", checked ? "text-subtle line-through" : "text-ink")}>{c}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
