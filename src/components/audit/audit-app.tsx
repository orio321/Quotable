"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CircleCheck,
  History,
  LoaderCircle,
  PlugZap,
  RefreshCw,
  Search,
  Sparkles,
  Unplug,
} from "lucide-react";
import { ModeBadge, usePersistentState, useStatus } from "@/components/client-ui";
import { PlatformGlyph } from "@/components/platform-icons";
import { Badge, Button, Card, Meter, ScoreRing, cx, inputClass } from "@/components/ui";
import { applyFieldValue, platformLabel } from "@/lib/audit/apply";
import { runAudit, scoreAudit } from "@/lib/audit/rules";
import { buildSampleSnapshot } from "@/lib/audit/sample";
import { PILLARS, type AuditIssue, type ChannelSnapshot, type Pillar } from "@/lib/audit/types";
import { PLATFORMS, type PlatformId } from "@/lib/platforms";
import { FixDrawer, SEVERITY_TONE } from "./fix-drawer";
import { ManualSnapshotForm } from "./manual-form";

interface FixLogEntry {
  id: string;
  title: string;
  how: "applied" | "saved" | "done";
  at: string;
}

interface AuditState {
  original: ChannelSnapshot;
  working: ChannelSnapshot;
  dismissed: string[];
  log: FixLogEntry[];
}

type Filter = "all" | "critical" | Pillar;

const PILLAR_HELP: Record<Pillar, string> = {
  AEO: "Be the answer that gets picked",
  GEO: "Get named and cited by AI",
  Hygiene: "Clean metadata, no stuffing",
  Consistency: "Fresh, steady publishing",
};

export function AuditApp() {
  const [status, reloadStatus] = useStatus();
  const [state, setState] = usePersistentState<AuditState | null>("lt.audit.v1", null);
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<"idle" | "loading" | "manual" | "setup">("idle");
  const [manualInit, setManualInit] = useState<(Partial<ChannelSnapshot> & { platform: PlatformId }) | null>(null);
  const [notice, setNotice] = useState<{ tone: "good" | "bad" | "info"; text: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    const h = window.location.hash;
    if (h === "#youtube-connected" || h === "#youtube-error") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the OAuth redirect result
      setNotice(
        h === "#youtube-connected"
          ? { tone: "good", text: "YouTube connected. You can now apply fixes straight to your channel." }
          : { tone: "bad", text: "Couldn't connect YouTube. Please try again." },
      );
      window.history.replaceState(null, "", "/audit");
      reloadStatus();
    }
  }, [reloadStatus]);

  const audit = useMemo(() => (state ? runAudit(state.working) : null), [state]);
  const baseline = useMemo(() => (state ? runAudit(state.original) : null), [state]);
  const openIssues = useMemo(
    () => (audit && state ? audit.issues.filter((i) => !state.dismissed.includes(i.id)) : []),
    [audit, state],
  );
  const score = audit ? scoreAudit(audit.rules, openIssues) : null;
  const startScore = baseline ? scoreAudit(baseline.rules, baseline.issues).overall : null;
  const filtered = openIssues.filter((i) =>
    filter === "all" ? true : filter === "critical" ? i.severity === "critical" || i.severity === "high" : i.pillar === filter,
  );
  const openIndex = openId ? filtered.findIndex((i) => i.id === openId) : -1;
  const openIssue = openIndex >= 0 ? filtered[openIndex] : null;

  const snapshot = state?.working;
  const connected = status?.youtube ?? null;
  const isRealYouTube = snapshot?.platform === "youtube" && snapshot.source === "youtube-api";
  const canApply = Boolean(isRealYouTube && connected && connected.channelId === snapshot?.id);
  const connectable = Boolean(isRealYouTube && status?.youtubeOAuth && !canApply);

  function start(s: ChannelSnapshot) {
    setState({ original: s, working: s, dismissed: [], log: [] });
    setPhase("idle");
    setOpenId(null);
    setFilter("all");
  }

  async function auditUrl() {
    if (!url.trim()) return;
    setPhase("loading");
    setNotice(null);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const body = (await res.json()) as {
        snapshot?: ChannelSnapshot;
        needsManual?: boolean;
        needsSetup?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(body.error ?? "Audit failed.");
      if (body.needsSetup) {
        setNotice({ tone: "info", text: body.message ?? "YouTube isn't configured." });
        setManualInit({ platform: "youtube", url });
        setPhase("setup");
        return;
      }
      if (!body.snapshot) throw new Error("No data returned.");
      if (body.needsManual) {
        setManualInit(body.snapshot);
        setPhase("manual");
        return;
      }
      start(body.snapshot);
    } catch (err) {
      setNotice({ tone: "bad", text: (err as Error).message });
      setPhase("idle");
    }
  }

  function saveFix(issue: AuditIssue, value: string, how: "applied" | "saved") {
    if (!state) return;
    const nextIdx = filtered.findIndex((i) => i.id === issue.id);
    const nextId = filtered[nextIdx + 1]?.id ?? filtered[nextIdx - 1]?.id ?? null;
    const working = applyFieldValue(state.working, issue, value);
    const stillOpen = runAudit(working).issues.some((i) => i.id === issue.id);
    setState({
      ...state,
      working,
      dismissed: stillOpen ? [...state.dismissed, issue.id] : state.dismissed,
      log: [{ id: issue.id, title: issue.title, how, at: new Date().toISOString() }, ...state.log].slice(0, 50),
    });
    setNotice({
      tone: "good",
      text: how === "applied" ? "Published to YouTube. Score updated." : "Fix saved and copied. Paste it on the platform if you haven't yet.",
    });
    setOpenId(nextId);
  }

  function markDone(issue: AuditIssue) {
    if (!state) return;
    const nextIdx = filtered.findIndex((i) => i.id === issue.id);
    const nextId = filtered[nextIdx + 1]?.id ?? filtered[nextIdx - 1]?.id ?? null;
    const working = applyFieldValue(state.working, issue, "");
    setState({
      ...state,
      working,
      dismissed: [...state.dismissed, issue.id],
      log: [{ id: issue.id, title: issue.title, how: "done" as const, at: new Date().toISOString() }, ...state.log].slice(0, 50),
    });
    setOpenId(nextId);
  }

  async function disconnect() {
    await fetch("/api/youtube/disconnect", { method: "POST" });
    reloadStatus();
  }

  /* ------------------------------------------------------------ render */

  if (!state || phase === "manual" || phase === "setup") {
    return (
      <div className="mx-auto max-w-3xl px-5 pt-10">
        <div className="text-center">
          <h1 className="text-[34px] leading-tight font-medium tracking-[-0.03em] text-ink sm:text-[42px]">
            Audit your channel. <span className="text-brand-500">Fix it right here.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-[15px] text-muted">
            Paste your channel or profile link. Quotable checks it against the AEO & GEO rules, lists every mistake,
            and you fix each one in a click without leaving the page.
          </p>
        </div>

        <Card className="mt-8 p-3">
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              auditUrl();
            }}
          >
            <label htmlFor="audit-url" className="sr-only">
              Channel or profile link
            </label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
              <input
                id="audit-url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="youtube.com/@yourchannel · instagram.com/you · x.com/you"
                className={cx(inputClass, "h-12 border-transparent pl-10 shadow-none")}
              />
            </div>
            <Button type="submit" size="lg" variant="dark" disabled={phase === "loading" || !url.trim()}>
              {phase === "loading" ? <LoaderCircle className="size-4 animate-spin" /> : null}
              {phase === "loading" ? "Auditing…" : "Audit"}
              {phase !== "loading" ? <ArrowRight className="size-4" /> : null}
            </Button>
          </form>
        </Card>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[13px] text-muted">
          <span className="flex items-center gap-2">
            {(Object.keys(PLATFORMS) as PlatformId[]).map((p) => (
              <PlatformGlyph key={p} platform={p} className="size-4" aria-label={PLATFORMS[p].label} />
            ))}
          </span>
          <span aria-hidden>·</span>
          <button type="button" className="font-medium text-brand-600 hover:underline" onClick={() => start(buildSampleSnapshot(new Date()))}>
            Try a sample channel
          </button>
          <span aria-hidden>·</span>
          <button
            type="button"
            className="font-medium text-ink-soft hover:underline"
            onClick={() => {
              setManualInit({ platform: "instagram" });
              setPhase("manual");
            }}
          >
            Enter details by hand
          </button>
        </div>

        {notice ? <Notice notice={notice} onClose={() => setNotice(null)} className="mt-6" /> : null}

        {phase === "setup" ? (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button variant="brand" onClick={() => start(buildSampleSnapshot(new Date()))}>
              <Sparkles className="size-4" /> Try the sample channel
            </Button>
            <Button variant="outline" onClick={() => setPhase("manual")}>
              Enter my channel by hand
            </Button>
            {status?.youtubeOAuth ? (
              <a href="/api/youtube/auth" className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line-strong bg-white px-4 text-sm font-medium hover:bg-panel">
                <PlugZap className="size-4" /> Connect YouTube
              </a>
            ) : null}
          </div>
        ) : null}

        {phase === "manual" && manualInit ? (
          <div className="mt-6">
            <ManualSnapshotForm initial={manualInit} onSubmit={start} onCancel={() => setPhase("idle")} />
          </div>
        ) : (
          <div className="mt-12 grid gap-3 sm:grid-cols-2">
            {[
              ["Transcripts & captions", "The transcript is what gets indexed. We flag videos without a clean caption file."],
              ["Answer-first descriptions", "The first two lines should be the question and the short answer."],
              ["Titles shaped like a search", "Titles that match the question people actually type."],
              ["Chapters, FAQ & sources", "Each section question becomes a chapter. Cited facts get pulled."],
              ["Who you are, everywhere", "A bio that names your topic, audience, place, brand and website."],
              ["Hygiene & freshness", "Hashtag counts, keyword stuffing, hype titles and posting rhythm."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl border border-line bg-white p-4">
                <p className="flex items-center gap-2 text-[14px] font-medium text-ink">
                  <CircleCheck className="size-4 text-brand-500" /> {t}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{d}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const s = state.working;
  const grouped = groupIssues(filtered);
  const fixedCount = state.log.length;

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8">
      {/* Header */}
      <Card className="overflow-hidden">
        <div className="glow-brand-soft flex flex-col gap-6 p-5 sm:p-6 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            {s.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- remote avatar from the platform
              <img src={s.avatar} alt="" className="size-14 shrink-0 rounded-2xl object-cover" />
            ) : (
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-ink text-[20px] font-semibold text-white">
                {(s.name || "?").slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="ink">
                  <PlatformGlyph platform={s.platform} className="size-3" /> {platformLabel(s)}
                </Badge>
                <Badge tone={s.source === "youtube-api" ? "good" : s.source === "sample" ? "brand" : "neutral"}>
                  {s.source === "youtube-api" ? "Live data" : s.source === "sample" ? "Sample channel" : "Your snapshot"}
                </Badge>
              </div>
              <h1 className="mt-1.5 truncate text-[22px] font-medium tracking-[-0.02em] text-ink">{s.name || s.handle || "Your profile"}</h1>
              <p className="text-[13px] text-muted">
                {[
                  s.handle,
                  s.stats?.subscribers !== undefined ? `${compact(s.stats.subscribers)} subscribers` : null,
                  s.stats?.followers !== undefined ? `${compact(s.stats.followers)} followers` : null,
                  s.posts.length ? `${s.posts.length} recent ${PLATFORMS[s.platform].postLabel}s checked` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5">
            {score ? <ScoreRing score={score.overall} size={112} label="AEO/GEO score" /> : null}
            <div className="w-48 space-y-2.5">
              {score
                ? PILLARS.filter((p) => score.pillars[p] !== null).map((p) => (
                    <div key={p} title={PILLAR_HELP[p]}>
                      <div className="mb-1 flex justify-between text-[12px]">
                        <span className="font-medium text-ink">{p}</span>
                        <span className="text-muted tabular-nums">{score.pillars[p]}</span>
                      </div>
                      <Meter value={score.pillars[p]} />
                    </div>
                  ))
                : null}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3 text-[13px] sm:px-6">
          <span className="font-medium text-ink">
            {openIssues.length} to fix
            <span className="font-normal text-muted">
              {" "}
              · {fixedCount} fixed
              {startScore !== null && score && score.overall !== startScore ? ` · started at ${startScore}` : ""}
            </span>
          </span>
          <span className="ml-auto flex items-center gap-2">
            <ModeBadge status={status} />
            <Button size="sm" variant="ghost" onClick={() => setState(null)}>
              <RefreshCw className="size-3.5" /> New audit
            </Button>
          </span>
        </div>
      </Card>

      {/* YouTube connect */}
      {isRealYouTube ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 text-[13px]">
          {canApply ? (
            <>
              <span className="flex items-center gap-2 text-ink">
                <span className="size-2 rounded-full bg-good" /> Connected to <strong className="font-medium">{connected?.title}</strong>.
                Fixes publish straight to YouTube.
              </span>
              <Button size="sm" variant="ghost" className="ml-auto" onClick={disconnect}>
                <Unplug className="size-3.5" /> Disconnect
              </Button>
            </>
          ) : connected ? (
            <>
              <span className="text-muted">
                Connected as <strong className="font-medium text-ink">{connected.title}</strong>, but this audit is for another channel. Fixes are copied instead of applied.
              </span>
              <Button size="sm" variant="ghost" className="ml-auto" onClick={disconnect}>
                Switch account
              </Button>
            </>
          ) : status?.youtubeOAuth ? (
            <>
              <span className="text-ink-soft">Own this channel? Connect it and every fix publishes to YouTube from here.</span>
              <a href="/api/youtube/auth" className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg bg-ink px-3 text-[13px] font-medium text-white hover:bg-ink-soft">
                <PlugZap className="size-3.5" /> Connect YouTube
              </a>
            </>
          ) : (
            <span className="text-muted">
              Tip: set up Google OAuth (see README) to publish fixes to YouTube straight from this page.
            </span>
          )}
        </div>
      ) : null}

      {notice ? <Notice notice={notice} onClose={() => setNotice(null)} className="mt-3" /> : null}
      {s.notes?.length && s.source === "sample" ? <p className="mt-3 text-[12.5px] text-muted">{s.notes[0]}</p> : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <div className="min-w-0">
          {/* Filters */}
          <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter issues">
            {(["all", "critical", ...PILLARS] as Filter[]).map((f) => {
              const count =
                f === "all"
                  ? openIssues.length
                  : f === "critical"
                    ? openIssues.filter((i) => i.severity === "critical" || i.severity === "high").length
                    : openIssues.filter((i) => i.pillar === f).length;
              if (f !== "all" && count === 0) return null;
              return (
                <button
                  key={f}
                  role="tab"
                  aria-selected={filter === f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={cx(
                    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium transition",
                    filter === f ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-soft hover:text-ink",
                  )}
                >
                  {f === "all" ? "All" : f === "critical" ? "Most important" : f}
                  <span className={cx("tabular-nums", filter === f ? "text-white/70" : "text-subtle")}>{count}</span>
                </button>
              );
            })}
          </div>

          {openIssues.length === 0 ? (
            <Card className="p-8 text-center">
              <CircleCheck className="mx-auto size-10 text-good" />
              <h2 className="mt-3 text-[20px] font-medium text-ink">Everything checks out</h2>
              <p className="mt-1 text-[14px] text-muted">
                No open issues. Keep publishing one question per video with Script Studio.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {grouped.map(([group, items]) => (
                <Card key={group} className="overflow-hidden">
                  <div className="flex flex-wrap items-center gap-2 border-b border-line bg-panel/60 px-4 py-2.5">
                    <p className="text-[13.5px] font-medium text-ink">{group}</p>
                    <Badge tone={SEVERITY_TONE[items[0].severity]} className="capitalize">
                      {items[0].severity}
                    </Badge>
                    <Badge>{items[0].pillar}</Badge>
                    {items[0].playbookRule ? <Badge tone="brand">Rule {items[0].playbookRule}</Badge> : null}
                    <span className="ml-auto text-[12px] text-muted tabular-nums">{items.length}</span>
                  </div>
                  <ul className="divide-y divide-line">
                    {items.map((issue) => (
                      <li key={issue.id}>
                        <button
                          type="button"
                          onClick={() => setOpenId(issue.id)}
                          className="group flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-brand-50/50"
                        >
                          <span
                            className={cx(
                              "size-2 shrink-0 rounded-full",
                              issue.severity === "critical" ? "bg-bad" : issue.severity === "high" ? "bg-warn" : issue.severity === "medium" ? "bg-brand-400" : "bg-line-strong",
                            )}
                          />
                          <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink">{issue.title}</span>
                          <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-brand-600 opacity-80 transition group-hover:opacity-100">
                            Fix <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:sticky lg:top-24">
          {audit?.passed.length ? (
            <Card className="p-4">
              <p className="text-[13px] font-medium text-ink">What’s working</p>
              <ul className="mt-2 space-y-1.5">
                {audit.passed.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-[12.5px] text-ink-soft">
                    <CircleCheck className="size-3.5 shrink-0 text-good" /> {p}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
              <History className="size-3.5" /> Fix log
            </p>
            {state.log.length ? (
              <ul className="mt-2 space-y-2">
                {state.log.slice(0, 8).map((l, i) => (
                  <li key={`${l.id}-${i}`} className="text-[12.5px] leading-snug">
                    <span className={cx("font-medium", l.how === "applied" ? "text-good" : "text-ink")}>
                      {l.how === "applied" ? "Published" : l.how === "done" ? "Done" : "Saved"}
                    </span>
                    <span className="text-muted"> · {l.title}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[12.5px] text-muted">Fixes you make show up here.</p>
            )}
          </Card>
        </div>
      </div>

      {openIssue ? (
        <FixDrawer
          key={openIssue.id}
          issue={openIssue}
          snapshot={s}
          index={openIndex}
          total={filtered.length}
          canApplyToYouTube={canApply}
          youtubeConnectable={connectable}
          onClose={() => setOpenId(null)}
          onPrev={() => setOpenId(filtered[(openIndex - 1 + filtered.length) % filtered.length]?.id ?? null)}
          onNext={() => setOpenId(filtered[(openIndex + 1) % filtered.length]?.id ?? null)}
          onSave={(value, how) => saveFix(openIssue, value, how)}
          onDone={() => markDone(openIssue)}
        />
      ) : null}
    </div>
  );
}

function groupIssues(issues: AuditIssue[]): [string, AuditIssue[]][] {
  const map = new Map<string, AuditIssue[]>();
  for (const i of issues) {
    const list = map.get(i.group) ?? [];
    list.push(i);
    map.set(i.group, list);
  }
  return Array.from(map.entries());
}

function compact(n: number): string {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function Notice({
  notice,
  onClose,
  className,
}: {
  notice: { tone: "good" | "bad" | "info"; text: string };
  onClose: () => void;
  className?: string;
}) {
  const tone =
    notice.tone === "good"
      ? "border-green-100 bg-good-soft text-good"
      : notice.tone === "bad"
        ? "border-red-100 bg-bad-soft text-bad"
        : "border-line bg-white text-ink-soft";
  return (
    <div role="status" className={cx("flex items-start gap-3 rounded-2xl border px-4 py-3 text-[13px]", tone, className)}>
      <span className="flex-1">{notice.text}</span>
      <button type="button" onClick={onClose} className="text-[12px] underline opacity-70 hover:opacity-100">
        Dismiss
      </button>
    </div>
  );
}
