"use client";

import { useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { PlatformGlyph } from "@/components/platform-icons";
import { Button, Label, cx, inputClass } from "@/components/ui";
import { FORMATS, FORMAT_LIST, LANGUAGES, TONES, formatDuration, type FormatId } from "@/lib/platforms";
import type { StudioRequest } from "@/lib/schema";

export type StudioForm = StudioRequest;

export const DEFAULT_FORM: StudioForm = {
  idea: "",
  format: "youtube-video",
  duration: 90,
  language: "English",
  tone: "Clear & friendly",
  brand: "",
  website: "",
  location: "",
  credibility: "",
  notes: "",
  repurpose: [],
};

const QUICK_LANGUAGES: { value: string; label: string; note?: string }[] = [
  { value: "English", label: "English" },
  { value: "Hinglish", label: "Hinglish", note: "Hindi + English" },
  { value: "Hindi", label: "हिंदी" },
];

const EXAMPLES = [
  "how to start a cloud kitchen in Pune",
  "SIP mein har mahine kitna invest karna chahiye",
  "best budget phone under ₹20,000",
  "how to get your first 1,000 YouTube subscribers",
];

export function StudioFormPanel({
  form,
  setForm,
  onSubmit,
  busy,
}: {
  form: StudioForm;
  setForm: (f: StudioForm) => void;
  onSubmit: () => void;
  busy: boolean;
}) {
  const [moreOpen, setMoreOpen] = useState(Boolean(form.credibility || form.notes));
  const format = FORMATS[form.format];
  const update = <K extends keyof StudioForm>(key: K, value: StudioForm[K]) => setForm({ ...form, [key]: value });

  const setFormat = (id: FormatId) => {
    const f = FORMATS[id];
    setForm({
      ...form,
      format: id,
      duration: f.durations.includes(form.duration) ? form.duration : f.defaultDuration,
      repurpose: form.repurpose.filter((r) => r !== id),
    });
  };

  const toggleRepurpose = (id: FormatId) =>
    update("repurpose", form.repurpose.includes(id) ? form.repurpose.filter((r) => r !== id) : [...form.repurpose, id]);

  const canSubmit = form.idea.trim().length >= 3 && !busy;

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) onSubmit();
      }}
    >
      <div>
        <Label htmlFor="idea" hint="Just the idea, no script needed">
          Your video idea
        </Label>
        <textarea
          id="idea"
          rows={4}
          value={form.idea}
          onChange={(e) => update("idea", e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && canSubmit) onSubmit();
          }}
          placeholder="e.g. how to start a cloud kitchen in Pune with a small budget"
          className={cx(inputClass, "min-h-[112px] resize-y text-[15px] leading-relaxed")}
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => update("idea", ex)}
              className="rounded-full border border-line bg-panel px-2.5 py-1 text-[12px] text-muted transition hover:border-line-strong hover:text-ink"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label>Where will you post it?</Label>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
          {FORMAT_LIST.map((f) => {
            const active = f.id === form.format;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFormat(f.id)}
                className={cx(
                  "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition",
                  active ? "border-ink bg-ink text-white shadow-soft" : "border-line-strong bg-white text-ink hover:border-subtle",
                )}
              >
                <PlatformGlyph platform={f.platform} className={cx("size-4 shrink-0", active ? "text-brand-300" : "text-muted")} />
                <span className="truncate">{f.label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12px] text-muted">
          {format.ruleSet === "reel"
            ? "Short-form keeps 4 rules: question, answer, one real number, brand."
            : "Long-form uses all 8 script rules."}
        </p>
      </div>

      <div>
        <Label>Length</Label>
        <div className="flex flex-wrap gap-1.5">
          {format.durations.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={form.duration === d}
              onClick={() => update("duration", d)}
              className={cx(
                "h-9 rounded-[10px] border px-3 text-[13px] font-medium tabular-nums transition",
                form.duration === d ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line-strong bg-white text-ink hover:border-subtle",
              )}
            >
              {formatDuration(d)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label
          hint={
            form.language === "Hinglish"
              ? "Roman script, the way Indian creators talk"
              : form.language !== "English" && form.language !== "Hindi"
                ? `Tip: type your idea in ${form.language} too`
                : undefined
          }
        >
          Script language
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_LANGUAGES.map((l) => (
            <button
              key={l.value}
              type="button"
              aria-pressed={form.language === l.value}
              onClick={() => update("language", l.value)}
              className={cx(
                "inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-medium transition",
                form.language === l.value ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line-strong bg-white text-ink hover:border-subtle",
              )}
            >
              {l.label}
              {l.note ? <span className="text-[11px] font-normal text-muted">{l.note}</span> : null}
            </button>
          ))}
          <select
            aria-label="More languages"
            value={QUICK_LANGUAGES.some((l) => l.value === form.language) ? "" : form.language}
            onChange={(e) => e.target.value && update("language", e.target.value)}
            className={cx(inputClass, "h-9 w-auto py-0 pr-8 text-[13px]", !QUICK_LANGUAGES.some((l) => l.value === form.language) && "border-brand-500 text-brand-700")}
          >
            <option value="">More…</option>
            {LANGUAGES.filter((l) => !QUICK_LANGUAGES.some((q) => q.value === l)).map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <Label htmlFor="tone">Tone</Label>
        <select id="tone" value={form.tone} onChange={(e) => update("tone", e.target.value)} className={inputClass}>
          {TONES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="brand" hint="Said at the end">
            Brand / channel
          </Label>
          <input id="brand" value={form.brand} onChange={(e) => update("brand", e.target.value)} placeholder="Quotable" className={inputClass} />
        </div>
        <div>
          <Label htmlFor="website">Website</Label>
          <input id="website" value={form.website} onChange={(e) => update("website", e.target.value)} placeholder="quotable.in" className={inputClass} />
        </div>
      </div>

      <div>
        <Label htmlFor="location" hint="Local answers win local searches">
          Audience location
        </Label>
        <input
          id="location"
          value={form.location}
          onChange={(e) => update("location", e.target.value)}
          placeholder="e.g. India, Mumbai, Dubai (optional)"
          className={inputClass}
        />
      </div>

      <div className="rounded-2xl border border-line bg-panel">
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        >
          <span>
            <span className="block text-[13px] font-medium text-ink">Make it more accurate</span>
            <span className="block text-[12px] text-muted">Your credentials and facts (optional)</span>
          </span>
          <ChevronDown className={cx("size-4 text-muted transition", moreOpen && "rotate-180")} />
        </button>
        {moreOpen ? (
          <div className="space-y-4 border-t border-line px-4 pt-3 pb-4">
            <div>
              <Label htmlFor="cred" hint="Rule 3">
                Why should people trust you?
              </Label>
              <textarea
                id="cred"
                rows={2}
                value={form.credibility}
                onChange={(e) => update("credibility", e.target.value)}
                placeholder="e.g. I've run a cloud kitchen in Pune for 3 years"
                className={cx(inputClass, "resize-y")}
              />
            </div>
            <div>
              <Label htmlFor="notes" hint="Numbers come from here first">
                Facts, numbers & sources
              </Label>
              <textarea
                id="notes"
                rows={4}
                value={form.notes}
                onChange={(e) => update("notes", e.target.value)}
                placeholder="Paste notes, a blog post, prices, data… The script uses your numbers instead of guessing."
                className={cx(inputClass, "resize-y")}
              />
            </div>
          </div>
        ) : null}
      </div>

      <div>
        <Label hint="Optional">Also repurpose for</Label>
        <div className="flex flex-wrap gap-1.5">
          {FORMAT_LIST.filter((f) => f.id !== form.format).map((f) => {
            const on = form.repurpose.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggleRepurpose(f.id)}
                className={cx(
                  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12.5px] transition",
                  on ? "border-brand-300 bg-brand-50 text-brand-700" : "border-line-strong bg-white text-muted hover:text-ink",
                )}
              >
                <PlatformGlyph platform={f.platform} className="size-3.5" />
                {f.short}
              </button>
            );
          })}
        </div>
      </div>

      <Button type="submit" variant="brand" size="lg" className="w-full" disabled={!canSubmit}>
        <Sparkles className="size-4" />
        {busy ? "Generating…" : "Generate content pack"}
      </Button>
    </form>
  );
}
