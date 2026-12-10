"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  ExternalLink,
  LoaderCircle,
  ScanSearch,
  Sparkles,
  Upload,
  WandSparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { PlatformGlyph } from "@/components/platform-icons";
import { Badge, Button, Kbd, cx, inputClass } from "@/components/ui";
import {
  COUNTRIES,
  VIDEO_LANGUAGES,
  fixContext,
  fixKindFor,
  studioLink,
  youtubeApplyPayload,
} from "@/lib/audit/apply";
import type { AuditIssue, ChannelSnapshot } from "@/lib/audit/types";
import { ruleByNo } from "@/lib/playbook";
import { aiHeaders } from "@/lib/ai-key";
import type { FixResult } from "@/lib/schema";

export const SEVERITY_TONE = { critical: "bad", high: "warn", medium: "brand", low: "neutral" } as const;

export function FixDrawer({
  issue,
  snapshot,
  index,
  total,
  canApplyToYouTube,
  youtubeConnectable,
  onClose,
  onPrev,
  onNext,
  onSave,
  onDone,
}: {
  issue: AuditIssue;
  snapshot: ChannelSnapshot;
  index: number;
  total: number;
  canApplyToYouTube: boolean;
  youtubeConnectable: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSave: (value: string, how: "applied" | "saved") => void;
  onDone: () => void;
}) {
  const post = issue.postId ? snapshot.posts.find((p) => p.id === issue.postId) : undefined;
  const [value, setValue] = useState(issue.current);
  const [notes, setNotes] = useState<string[]>([]);
  const [mode, setMode] = useState<string | null>(null);
  const [busy, setBusy] = useState<"ai" | "apply" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const rule = issue.playbookRule ? ruleByNo(issue.playbookRule) : null;
  const kind = fixKindFor(issue);
  const payload = youtubeApplyPayload(issue, value || "x");
  const showApply = canApplyToYouTube && payload !== null;
  const link = studioLink(snapshot, issue);
  const overLimit = issue.limit ? value.length > issue.limit : false;

  useEffect(() => {
    panelRef.current?.focus();
  }, [issue.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.tagName === "TEXTAREA" || (e.target as HTMLElement)?.tagName === "INPUT";
      if (e.key === "Escape") onClose();
      if (!typing && e.key === "ArrowRight") onNext();
      if (!typing && e.key === "ArrowLeft") onPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onNext, onPrev]);

  async function writeForMe() {
    if (!kind) return;
    setBusy("ai");
    setError(null);
    try {
      const res = await fetch("/api/fix", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...aiHeaders() },
        body: JSON.stringify({
          kind,
          platform: snapshot.platform,
          problem: `${issue.title}. ${issue.why} How to fix: ${issue.howToFix}`,
          current: issue.current,
          context: fixContext(snapshot, issue),
        }),
      });
      const body = (await res.json()) as { result?: FixResult; mode?: string; error?: string };
      if (!res.ok || !body.result) throw new Error(body.error ?? "Couldn't write a fix.");
      setValue(body.result.value);
      setNotes(body.result.notes);
      setMode(body.mode ?? "ai");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function applyToYouTube() {
    const body = youtubeApplyPayload(issue, value);
    if (!body) return;
    setBusy("apply");
    setError(null);
    try {
      const res = await fetch("/api/youtube/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error ?? "YouTube rejected the change.");
      onSave(value, "applied");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function copyAndSave() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* clipboard blocked: still save */
    }
    onSave(value, "saved");
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="fix-title">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative flex h-full w-full max-w-[580px] animate-fade-up flex-col bg-white shadow-2xl outline-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={onPrev} aria-label="Previous issue" className="px-2">
              <ArrowLeft className="size-4" />
            </Button>
            <span className="text-[12.5px] text-muted tabular-nums">
              Issue {index + 1} of {total}
            </span>
            <Button size="sm" variant="ghost" onClick={onNext} aria-label="Next issue" className="px-2">
              <ArrowRight className="size-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[11.5px] text-subtle sm:inline">
              <Kbd>←</Kbd> <Kbd>→</Kbd> to move · <Kbd>Esc</Kbd>
            </span>
            <Button size="sm" variant="ghost" onClick={onClose} aria-label="Close" className="px-2">
              <X className="size-4" />
            </Button>
          </div>
        </div>

        <div className="scroll-thin flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={SEVERITY_TONE[issue.severity]} className="capitalize">
              {issue.severity}
            </Badge>
            <Badge tone="ink">{issue.pillar}</Badge>
            {rule ? (
              <Badge tone="brand">
                Rule {rule.no} · {rule.name}
              </Badge>
            ) : null}
          </div>
          <h2 id="fix-title" className="mt-3 text-[20px] leading-snug font-medium tracking-[-0.01em] text-ink">
            {issue.title}
          </h2>

          {post ? (
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line p-2.5">
              {post.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote YouTube thumbnail, no optimization needed
                <img src={post.thumbnail} alt="" className="h-12 w-20 rounded-lg object-cover" />
              ) : (
                <span className="grid h-12 w-20 place-items-center rounded-lg bg-panel text-muted">
                  <PlatformGlyph platform={snapshot.platform} className="size-5" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium text-ink">{post.title || post.description.split("\n")[0] || "Post"}</p>
                <p className="text-[12px] text-muted">
                  {post.views !== undefined ? `${post.views.toLocaleString()} views` : ""}
                  {post.durationSec ? ` · ${Math.round(post.durationSec / 60)} min` : ""}
                </p>
              </div>
            </div>
          ) : null}

          <div className="mt-5 grid gap-3">
            <div className="rounded-2xl bg-panel p-4">
              <p className="text-[12px] font-medium tracking-wide text-subtle uppercase">Why it matters</p>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">{issue.why}</p>
            </div>
            <div className="rounded-2xl bg-panel p-4">
              <p className="text-[12px] font-medium tracking-wide text-subtle uppercase">How to fix it</p>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">{issue.howToFix}</p>
            </div>
          </div>

          {/* Fix area */}
          <div className="mt-6">
            {issue.fixType === "ai" ? (
              <>
                {issue.current ? (
                  <details className="mb-3 rounded-2xl border border-line">
                    <summary className="cursor-pointer px-4 py-2.5 text-[12.5px] font-medium text-muted">Current version</summary>
                    <pre className="scroll-thin max-h-48 overflow-auto border-t border-line px-4 py-3 font-sans text-[12.5px] leading-relaxed whitespace-pre-wrap text-ink-soft">
                      {issue.current}
                    </pre>
                  </details>
                ) : null}
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label htmlFor="fix-value" className="text-[13px] font-medium text-ink">
                    Your fix
                  </label>
                  <Button size="sm" variant="soft" onClick={writeForMe} disabled={busy !== null}>
                    {busy === "ai" ? <LoaderCircle className="size-3.5 animate-spin" /> : <WandSparkles className="size-3.5" />}
                    {busy === "ai" ? "Writing…" : notes.length ? "Write another" : "Write it for me"}
                  </Button>
                </div>
                <textarea
                  id="fix-value"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  rows={issue.field === "videoTitle" || issue.field === "displayName" ? 2 : issue.field === "videoTags" || issue.field === "channelKeywords" || issue.field === "bio" ? 4 : 12}
                  className={cx(inputClass, "resize-y text-[14px] leading-relaxed", overLimit && "border-bad focus:border-bad focus:ring-red-100")}
                  placeholder="Write the fix here, or press “Write it for me”."
                />
                {issue.limit ? (
                  <p className={cx("mt-1 text-right text-[12px] tabular-nums", overLimit ? "text-bad" : "text-muted")}>
                    {value.length} / {issue.limit}
                  </p>
                ) : null}
                {notes.length ? (
                  <div className="mt-2 rounded-xl border border-brand-100 bg-brand-50/60 p-3">
                    <p className="flex items-center gap-1.5 text-[12px] font-medium text-brand-700">
                      <Sparkles className="size-3.5" />
                      {mode === "demo" ? "Template: fill the [brackets]" : "What changed"}
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[12.5px] text-ink-soft">
                      {notes.map((n, i) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            ) : issue.fixType === "select" ? (
              <div>
                <label htmlFor="fix-select" className="mb-2 block text-[13px] font-medium text-ink">
                  {issue.field === "country" ? "Country" : "Video language"}
                </label>
                <select id="fix-select" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass}>
                  <option value="">Choose…</option>
                  {(issue.field === "country" ? COUNTRIES : VIDEO_LANGUAGES).map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            ) : issue.field === "website" || issue.field === "location" ? (
              <div>
                <label htmlFor="fix-input" className="mb-2 block text-[13px] font-medium text-ink">
                  {issue.field === "website" ? "Your website" : "Your city / country"}
                </label>
                <input
                  id="fix-input"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={issue.field === "website" ? "yourbrand.com" : "Pune, India"}
                  className={inputClass}
                />
                <p className="mt-2 text-[12px] text-muted">Add it to your profile, then save it here so the audit is up to date.</p>
              </div>
            ) : (
              <div className="rounded-2xl border border-line p-4">
                <p className="text-[13px] font-medium text-ink">This one is done on the platform</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  Follow the steps above, then mark it done. Your score updates right away.
                </p>
                {issue.field === "captions" ? (
                  <Link
                    href="/checker"
                    className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-600 hover:text-brand-700"
                  >
                    <ScanSearch className="size-3.5" /> Clean up the transcript in Script Checker
                  </Link>
                ) : null}
              </div>
            )}
          </div>

          {error ? (
            <p role="alert" className="mt-3 rounded-xl border border-red-100 bg-bad-soft px-3 py-2 text-[12.5px] text-bad">
              {error}
            </p>
          ) : null}
        </div>

        {/* Footer actions */}
        <div className="border-t border-line bg-panel/60 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {issue.fixType === "manual" && issue.field !== "website" && issue.field !== "location" ? (
              <Button variant="dark" onClick={onDone}>
                <CircleCheck className="size-4" /> Mark as done
              </Button>
            ) : (
              <>
                {showApply ? (
                  <Button variant="brand" onClick={applyToYouTube} disabled={busy !== null || !value.trim() || overLimit}>
                    {busy === "apply" ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />}
                    Apply to YouTube
                  </Button>
                ) : null}
                <Button
                  variant={showApply ? "outline" : "dark"}
                  onClick={copyAndSave}
                  disabled={busy !== null || !value.trim() || value === issue.current}
                >
                  <CircleCheck className="size-4" />
                  {issue.fixType === "ai" ? "Copy & mark fixed" : "Save"}
                </Button>
              </>
            )}
            {link ? (
              <a
                href={link}
                target="_blank"
                rel="noreferrer"
                className="ml-auto inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-ink"
              >
                Open in YouTube Studio <ExternalLink className="size-3" />
              </a>
            ) : null}
          </div>
          {!canApplyToYouTube && youtubeConnectable && payload !== null ? (
            <p className="mt-2 text-[12px] text-muted">
              <a href="/api/youtube/auth" className="font-medium text-brand-600 hover:underline">
                Connect YouTube
              </a>{" "}
              to publish fixes straight from here.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
