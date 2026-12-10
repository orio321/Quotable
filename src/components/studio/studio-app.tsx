"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, CircleX, Clapperboard, FileText, Hash, Lightbulb, LoaderCircle, Sparkles, Target, Type } from "lucide-react";
import { ModeBadge, useAIReady, usePersistentState, useStatus } from "@/components/client-ui";
import { Button, Card, cx } from "@/components/ui";
import { aiHeaders, openAIDialog } from "@/lib/ai-key";
import { FORMATS } from "@/lib/platforms";
import { ContentPackSchema, GENERATE_STAGES, type ContentPack, type GenerateEvent, type GenerateStage } from "@/lib/schema";
import { DEFAULT_FORM, StudioFormPanel, type StudioForm } from "./studio-form";
import { StudioResults } from "./studio-results";

export const CHECKER_HANDOFF_KEY = "lt.checker.v1";

interface SavedResult {
  pack: ContentPack;
  req: StudioForm;
  mode: "ai" | "demo";
}

const STAGE_LABEL: Record<GenerateStage, string> = {
  strategy: "Finding the one query people search",
  script: "Writing the script, rule by rule",
  facts: "Building the fact sheet",
  packaging: "Writing titles and the answer-first description",
  metadata: "FAQ, tags and hashtags",
  distribution: "Stand-out ideas, repurposing and checklist",
};

export function StudioApp() {
  const router = useRouter();
  const [status] = useStatus();
  const ai = useAIReady();
  const [form, setForm] = usePersistentState<StudioForm>("lt.studio.form.v1", DEFAULT_FORM);
  const [saved, setSaved] = usePersistentState<SavedResult | null>("lt.studio.result.v1", null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<GenerateStage | null>(null);
  const [chars, setChars] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const result = saved && ContentPackSchema.safeParse(saved.pack).success && FORMATS[saved.req?.format] ? saved : null;

  async function generate() {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const request = { ...form };
    setBusy(true);
    setError(null);
    setStage("strategy");
    setChars(0);

    const handle = (event: GenerateEvent) => {
      if (event.type === "stage") setStage(event.stage);
      else if (event.type === "progress") setChars(event.chars);
      else if (event.type === "result") setSaved({ pack: event.pack, req: request, mode: event.mode });
      else if (event.type === "error") setError(event.message);
    };

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...aiHeaders() },
        body: JSON.stringify(request),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let nl: number;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (line) handle(JSON.parse(line) as GenerateEvent);
        }
      }
      if (buffer.trim()) handle(JSON.parse(buffer) as GenerateEvent);
    } catch (err) {
      if ((err as Error).name !== "AbortError") setError((err as Error).message || "Something went wrong.");
    } finally {
      setBusy(false);
      setStage(null);
    }
  }

  function openChecker(script: string) {
    if (!result) return;
    window.localStorage.setItem(
      CHECKER_HANDOFF_KEY,
      JSON.stringify({
        script,
        ruleSet: FORMATS[result.req.format].ruleSet,
        brand: result.req.brand,
        website: result.req.website,
        targetQuestion: result.pack.strategy.primaryQuestion,
      }),
    );
    router.push("/checker");
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-5 pt-8 lg:grid-cols-[400px_1fr] lg:items-start">
      <div className="scroll-thin lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:rounded-[22px]">
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h1 className="text-[22px] font-medium tracking-[-0.02em] text-ink">Script Studio</h1>
              <p className="text-[13px] text-muted">Idea in, publish-ready content pack out.</p>
            </div>
            <ModeBadge status={status} />
          </div>
          <StudioFormPanel form={form} setForm={setForm} onSubmit={generate} busy={busy} />
        </Card>
      </div>

      <div className="min-w-0">
        {error ? (
          <div role="alert" className="mb-4 flex items-start gap-3 rounded-2xl border border-red-100 bg-bad-soft p-4 text-[13.5px] text-bad">
            <CircleX className="mt-0.5 size-4 shrink-0" />
            <div className="flex-1">{error}</div>
            <button type="button" className="text-[12px] underline" onClick={() => setError(null)}>
              Dismiss
            </button>
          </div>
        ) : null}

        {!ai.ready && !ai.loading && !busy ? <ConnectAIBanner /> : null}

        {busy ? (
          <GeneratingCard stage={stage} chars={chars} ai={ai.ready} onCancel={() => abortRef.current?.abort()} />
        ) : result ? (
          <StudioResults
            key={result.pack.strategy.primaryQuestion + result.req.format}
            pack={result.pack}
            req={result.req}
            mode={result.mode}
            onOpenChecker={openChecker}
            onRegenerate={generate}
          />
        ) : (
          <EmptyState />
        )}
      </div>
    </div>
  );
}

function ConnectAIBanner() {
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-4 sm:flex-row sm:items-center">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-brand-600 shadow-soft">
        <Sparkles className="size-4" />
      </span>
      <div className="flex-1">
        <p className="text-[14px] font-medium text-ink">Want the complete script, not a draft?</p>
        <p className="text-[12.5px] leading-relaxed text-ink-soft">
          Right now Studio writes a full-length draft with [blanks] for your facts. Connect AI and it writes every line
          for your idea (English, Hinglish, Hindi and more), plus titles, description and tags.
        </p>
      </div>
      <Button variant="brand" size="sm" onClick={openAIDialog} className="shrink-0">
        Connect AI
      </Button>
    </div>
  );
}

function GeneratingCard({ stage, chars, ai, onCancel }: { stage: GenerateStage | null; chars: number; ai: boolean; onCancel: () => void }) {
  const current = stage ? GENERATE_STAGES.indexOf(stage) : 0;
  return (
    <Card className="overflow-hidden" aria-live="polite">
      <div className="glow-brand-soft p-6">
        <p className="text-[12px] font-medium tracking-wide text-subtle uppercase">{ai ? "Writing your content pack" : "Building your template"}</p>
        <h2 className="mt-1 text-[22px] font-medium tracking-[-0.02em] text-ink">This takes about a minute.</h2>
        <ol className="mt-6 space-y-3">
          {GENERATE_STAGES.map((s, i) => {
            const state = i < current ? "done" : i === current ? "active" : "todo";
            return (
              <li key={s} className="flex items-center gap-3">
                {state === "done" ? (
                  <CircleCheck className="size-5 text-good" />
                ) : state === "active" ? (
                  <LoaderCircle className="size-5 animate-spin text-brand-500" />
                ) : (
                  <span className="grid size-5 place-items-center">
                    <span className="size-2 rounded-full bg-line-strong" />
                  </span>
                )}
                <span className={cx("text-[14px]", state === "todo" ? "text-subtle" : "text-ink", state === "active" && "font-medium")}>
                  {STAGE_LABEL[s]}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="text-[12.5px] text-muted tabular-nums">{chars ? `${chars.toLocaleString()} characters written` : "Starting…"}</p>
          <Button size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
      <div className="shimmer h-1 bg-brand-100" />
    </Card>
  );
}

function EmptyState() {
  const items = [
    { icon: <Target className="size-4" />, title: "Strategy", text: "The one search question your idea answers, who asks it, and your angle." },
    { icon: <Clapperboard className="size-4" />, title: "8-rule script", text: "Question, short answer, credibility, question-led sections, sources, FAQ, recap and brand." },
    { icon: <Type className="size-4" />, title: "Titles", text: "Five options scored for length and query match." },
    { icon: <FileText className="size-4" />, title: "Answer-first description", text: "With chapters, an FAQ block and your brand." },
    { icon: <Hash className="size-4" />, title: "Tags & hashtags", text: "The exact query first, then variants and local versions." },
    { icon: <Lightbulb className="size-4" />, title: "Stand out & repurpose", text: "Ideas to beat other videos, captions for other platforms, and a checklist." },
  ];
  return (
    <Card className="overflow-hidden">
      <div className="glow-brand-soft p-6 sm:p-8">
        <p className="text-[12px] font-medium tracking-wide text-subtle uppercase">What you’ll get</p>
        <h2 className="mt-1 max-w-md text-[26px] leading-tight font-medium tracking-[-0.02em] text-ink">
          A full content pack, step by step, from one line.
        </h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {items.map((it) => (
            <div key={it.title} className="rounded-2xl border border-line bg-white/80 p-4">
              <p className="flex items-center gap-2 text-[14px] font-medium text-ink">
                <span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-600">{it.icon}</span>
                {it.title}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{it.text}</p>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
