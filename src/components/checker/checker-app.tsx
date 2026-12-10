"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown, Clock, LoaderCircle, RotateCcw, Sparkles, WandSparkles, X } from "lucide-react";
import { CopyButton, DownloadButton, ModeBadge, Segmented, usePersistentState, useStatus } from "@/components/client-ui";
import { Badge, Button, ButtonLink, Card, Label, ScoreRing, StatusIcon, cx, inputClass } from "@/components/ui";
import { aiHeaders } from "@/lib/ai-key";
import { lintScript, statusLabel, type RuleCheck } from "@/lib/lint";
import { ruleByNo } from "@/lib/playbook";
import type { RuleSet } from "@/lib/platforms";
import type { FixResult } from "@/lib/schema";
import { spokenOnly } from "@/lib/text";

interface CheckerState {
  script: string;
  ruleSet: RuleSet;
  brand: string;
  website: string;
  targetQuestion: string;
}

const EMPTY: CheckerState = { script: "", ruleSet: "long", brand: "", website: "", targetQuestion: "" };

const SAMPLE: CheckerState = {
  ruleSet: "long",
  brand: "Chai & Charts",
  website: "chaiandcharts.in",
  targetQuestion: "How much should you invest in a SIP every month?",
  script: `Hey guys, welcome back to the channel! In this video we will talk about SIPs and how much you should put in.

So a lot of people ask me this question. It really depends on many things, and this rule that everyone follows is not always right.

Basically you should invest as much as you can. Some experts say a certain percentage is good. You should also increase it over time because that amount grows.

Also, don't stop your SIP when the market falls. That's the biggest mistake.

So that's it for today. Like, share and subscribe!`,
};

export function CheckerApp() {
  const [status] = useStatus();
  const [state, setState, loaded] = usePersistentState<CheckerState>("lt.checker.v1", EMPTY);
  const [openId, setOpenId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [fixing, setFixing] = useState<string | null>(null);
  const [proposal, setProposal] = useState<{ checkId: string; result: FixResult; mode: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  const report = useMemo(() => lintScript(state), [state]);
  const update = <K extends keyof CheckerState>(key: K, value: CheckerState[K]) => setState((s) => ({ ...s, [key]: value }));

  async function requestFix(check: RuleCheck) {
    setFixing(check.id);
    setError(null);
    setProposal(null);
    try {
      const res = await fetch("/api/fix", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...aiHeaders() },
        body: JSON.stringify({
          kind: "script",
          platform: "youtube",
          problem: `${check.name}: ${check.detail}`,
          current: state.script,
          context: {
            brand: state.brand || undefined,
            website: state.website || undefined,
            targetQuestion: state.targetQuestion || undefined,
            ruleSet: state.ruleSet,
            ruleNo: check.ruleNo,
          },
        }),
      });
      const body = (await res.json()) as { result?: FixResult; mode?: string; error?: string };
      if (!res.ok || !body.result) throw new Error(body.error ?? "Fix failed.");
      setProposal({ checkId: check.id, result: body.result, mode: body.mode ?? "ai" });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setFixing(null);
    }
  }

  function applyProposal() {
    if (!proposal) return;
    setHistory((h) => [...h.slice(-9), state.script]);
    update("script", proposal.result.value);
    setProposal(null);
  }

  function undo() {
    const prev = history[history.length - 1];
    if (prev === undefined) return;
    update("script", prev);
    setHistory((h) => h.slice(0, -1));
  }

  const transcript = spokenOnly(state.script)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium tracking-[-0.02em] text-ink">Script Checker</h1>
          <p className="mt-1 max-w-xl text-[14px] text-muted">
            Paste any script or transcript. Each of the 8 AEO & GEO rules is checked as you type. Click a problem to fix
            it right here.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ModeBadge status={status} />
          <Button size="sm" variant="outline" onClick={() => setState(SAMPLE)}>
            Load a sample script
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start">
        {/* Editor */}
        <Card className="overflow-hidden">
          <div className="border-b border-line">
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              aria-expanded={settingsOpen}
              className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left"
            >
              <span className="text-[13px] font-medium text-ink">
                Settings{" "}
                <span className="font-normal text-muted">
                  · {state.ruleSet === "long" ? "Long-form, 8 rules" : "Short-form, 4 rules"}
                  {state.brand ? ` · ${state.brand}` : ""}
                </span>
              </span>
              <ChevronDown className={cx("size-4 text-muted transition", settingsOpen && "rotate-180")} />
            </button>
            {settingsOpen ? (
              <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label>Format</Label>
                  <Segmented<RuleSet>
                    ariaLabel="Rule set"
                    value={state.ruleSet}
                    onChange={(v) => update("ruleSet", v)}
                    options={[
                      { value: "long", label: "Long video · 8 rules" },
                      { value: "reel", label: "Reel / Short / TikTok · 4 rules" },
                    ]}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="tq" hint="Rule 1 compares your first line to it">
                    Target search question
                  </Label>
                  <input
                    id="tq"
                    value={state.targetQuestion}
                    onChange={(e) => update("targetQuestion", e.target.value)}
                    placeholder="e.g. How much should you invest in a SIP every month?"
                    className={inputClass}
                  />
                </div>
                <div>
                  <Label htmlFor="cb">Brand</Label>
                  <input id="cb" value={state.brand} onChange={(e) => update("brand", e.target.value)} placeholder="Your brand" className={inputClass} />
                </div>
                <div>
                  <Label htmlFor="cw">Website</Label>
                  <input id="cw" value={state.website} onChange={(e) => update("website", e.target.value)} placeholder="yourbrand.com" className={inputClass} />
                </div>
              </div>
            ) : null}
          </div>

          <div className="p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="script">Script</Label>
              <div className="flex items-center gap-1.5">
                {history.length ? (
                  <Button size="sm" variant="ghost" onClick={undo}>
                    <RotateCcw className="size-3.5" /> Undo fix
                  </Button>
                ) : null}
                <CopyButton text={state.script} variant="ghost" />
                <DownloadButton filename="transcript.txt" text={transcript} label="Transcript .txt" variant="ghost" />
              </div>
            </div>
            <textarea
              id="script"
              value={state.script}
              onChange={(e) => update("script", e.target.value)}
              placeholder={loaded ? "Paste your script or video transcript here…" : ""}
              spellCheck
              className={cx(inputClass, "min-h-[460px] resize-y font-sans text-[15px] leading-[1.7]")}
            />
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[12.5px] text-muted tabular-nums">
              <span>{report.words} words</span>
              <span className="flex items-center gap-1">
                <Clock className="size-3.5" />~{report.seconds}s spoken
              </span>
              <span>Tip: put [stage directions] in brackets and they’re ignored.</span>
            </div>
          </div>
        </Card>

        {/* Report */}
        <div className="scroll-thin space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pb-2">
          <Card className="p-5">
            <div className="flex items-center gap-5">
              <ScoreRing score={report.score} size={104} label="Rule score" />
              <div className="space-y-2">
                <p className="text-[14px] font-medium text-ink">
                  {report.passed} / {report.applicable} rules pass
                </p>
                <div className="flex gap-1.5">
                  <Badge tone="brand">AEO {report.aeo}</Badge>
                  <Badge tone="ink">GEO {report.geo}</Badge>
                </div>
                <p className="text-[12px] leading-relaxed text-muted">AEO: be the answer that gets picked. GEO: get named and cited in AI answers.</p>
              </div>
            </div>
          </Card>

          {error ? (
            <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-100 bg-bad-soft p-3 text-[13px] text-bad">
              <span className="flex-1">{error}</span>
              <button type="button" aria-label="Dismiss" onClick={() => setError(null)}>
                <X className="size-4" />
              </button>
            </div>
          ) : null}

          <Card className="divide-y divide-line overflow-hidden">
            {report.checks.map((check) => (
              <CheckRow
                key={check.id}
                check={check}
                open={openId === check.id}
                onToggle={() => setOpenId(openId === check.id ? null : check.id)}
                onFix={() => requestFix(check)}
                fixing={fixing === check.id}
                canFix={state.script.trim().length > 0}
                proposal={proposal?.checkId === check.id ? proposal : null}
                onApply={applyProposal}
                onDiscard={() => setProposal(null)}
              />
            ))}
          </Card>

          <Card className="p-5">
            <p className="text-[13px] font-medium text-ink">No script yet?</p>
            <p className="mt-1 text-[12.5px] text-muted">Script Studio writes one from a single idea, already following all 8 rules.</p>
            <ButtonLink href="/studio" size="sm" variant="soft" className="mt-3">
              Open Script Studio <ArrowRight className="size-3.5" />
            </ButtonLink>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CheckRow({
  check,
  open,
  onToggle,
  onFix,
  fixing,
  canFix,
  proposal,
  onApply,
  onDiscard,
}: {
  check: RuleCheck;
  open: boolean;
  onToggle: () => void;
  onFix: () => void;
  fixing: boolean;
  canFix: boolean;
  proposal: { result: FixResult; mode: string } | null;
  onApply: () => void;
  onDiscard: () => void;
}) {
  const rule = check.ruleNo ? ruleByNo(check.ruleNo) : null;
  const fixable = check.status === "warn" || check.status === "fail";
  return (
    <div className={cx(open && "bg-panel/60")}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-panel"
      >
        <StatusIcon status={check.status} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-medium text-ink">
            {check.ruleNo ? `${check.ruleNo}. ` : ""}
            {check.name}
          </span>
          <span className="block truncate text-[12px] text-muted">{check.detail}</span>
        </span>
        <span
          className={cx(
            "shrink-0 text-[11.5px] font-medium",
            check.status === "pass" ? "text-good" : check.status === "warn" ? "text-warn" : check.status === "fail" ? "text-bad" : "text-subtle",
          )}
        >
          {statusLabel(check.status)}
        </span>
      </button>

      {open ? (
        <div className="space-y-3 px-4 pb-4 pl-11">
          <p className="text-[13px] leading-relaxed text-ink-soft">{check.detail}</p>
          {rule ? (
            <div className="rounded-xl border border-line bg-white p-3 text-[12.5px] leading-relaxed">
              <p className="text-ink">
                <span className="font-medium">Rule {rule.no}{rule.timing ? ` (${rule.timing})` : ""}:</span> {rule.summary}
              </p>
              <p className="mt-1 text-muted">Why: {rule.why}</p>
              <p className="mt-1.5 text-muted">
                Example: <span className="text-ink-soft italic">“{rule.example}”</span>
              </p>
            </div>
          ) : (
            <p className="text-[12.5px] text-muted">{check.fixHint}</p>
          )}
          {check.evidence.length && check.status !== "pass" ? (
            <ul className="space-y-1">
              {check.evidence.slice(0, 3).map((e, i) => (
                <li key={i} className="rounded-lg border-l-2 border-brand-300 bg-white px-2.5 py-1.5 text-[12.5px] text-ink-soft">
                  {e}
                </li>
              ))}
            </ul>
          ) : null}

          {fixable ? (
            proposal ? (
              <div className="animate-fade-up rounded-xl border border-brand-200 bg-white p-3">
                <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-brand-700">
                  <Sparkles className="size-3.5" /> {proposal.mode === "demo" ? "Template fix" : "Suggested fix"}
                </p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[12.5px] text-ink-soft">
                  {proposal.result.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ul>
                <pre className="scroll-thin mt-2 max-h-56 overflow-auto rounded-lg bg-panel p-2.5 font-sans text-[12.5px] leading-relaxed whitespace-pre-wrap text-ink">
                  {proposal.result.value}
                </pre>
                <div className="mt-2.5 flex gap-2">
                  <Button size="sm" variant="brand" onClick={onApply}>
                    Apply to script
                  </Button>
                  <Button size="sm" variant="ghost" onClick={onDiscard}>
                    Discard
                  </Button>
                </div>
              </div>
            ) : (
              <Button size="sm" variant="dark" onClick={onFix} disabled={fixing || !canFix}>
                {fixing ? <LoaderCircle className="size-3.5 animate-spin" /> : <WandSparkles className="size-3.5" />}
                {fixing ? "Fixing…" : "Fix this"}
              </Button>
            )
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
