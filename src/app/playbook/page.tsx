import type { Metadata } from "next";
import { ArrowRight, CircleCheck, CircleX } from "lucide-react";
import { PlatformGlyph } from "@/components/platform-icons";
import { Badge, ButtonLink, Card, Eyebrow } from "@/components/ui";
import { PLATFORMS, type PlatformId } from "@/lib/platforms";
import { GLOBAL_RULES, SCRIPT_RULES } from "@/lib/playbook";

export const metadata: Metadata = {
  title: "The AEO & GEO script rules",
  description:
    "The 8 things every video script needs so Google, AI Overviews, ChatGPT and Perplexity pick it up, in the order they appear in the script.",
};

export default function PlaybookPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 pt-12">
      <Eyebrow>Playbook</Eyebrow>
      <h1 className="mt-4 text-[40px] leading-[1.05] font-medium tracking-[-0.035em] text-ink sm:text-[52px]">
        AEO & GEO script rules
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">
        The 8 things every video script needs so Google, AI Overviews, ChatGPT and Perplexity pick it up. This is also the
        order they appear in the script. Script Studio writes in this order, the Script Checker scores against it, and the
        Channel Audit applies it to your titles, descriptions and profile.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-[12px] font-medium tracking-wide text-subtle uppercase">AEO, Answer Engine Optimization</p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
            Be the answer that gets picked: Google’s featured answers, AI Overviews, voice assistants and YouTube search.
            Rules 1, 2, 4 and 7.
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-[12px] font-medium tracking-wide text-subtle uppercase">GEO, Generative Engine Optimization</p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
            Get named and cited inside ChatGPT, Gemini, Perplexity and Copilot answers. Rules 3, 5, 6 and 8.
          </p>
        </Card>
      </div>

      <ol className="mt-12 space-y-4">
        {SCRIPT_RULES.map((r) => (
          <li key={r.no}>
            <Card className="p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[34px] leading-none font-medium tracking-tight text-brand-500 tabular-nums">{r.no}</span>
                <h2 className="ml-1 text-[20px] font-medium tracking-[-0.01em] text-ink">{r.name}</h2>
                <span className="ml-auto flex gap-1.5">
                  {r.timing ? <Badge>{r.timing}</Badge> : null}
                  <Badge tone="ink">{r.engine}</Badge>
                  {r.reel ? <Badge tone="brand">Reels too</Badge> : null}
                </span>
              </div>
              <p className="mt-4 text-[15px] leading-relaxed text-ink">{r.summary}</p>
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{r.why}</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <ul className="space-y-1.5">
                  {r.doThis.map((d) => (
                    <li key={d} className="flex items-start gap-2 text-[13.5px] text-ink-soft">
                      <CircleCheck className="mt-0.5 size-4 shrink-0 text-good" /> {d}
                    </li>
                  ))}
                </ul>
                <ul className="space-y-1.5">
                  {r.avoid.map((d) => (
                    <li key={d} className="flex items-start gap-2 text-[13.5px] text-ink-soft">
                      <CircleX className="mt-0.5 size-4 shrink-0 text-bad" /> {d}
                    </li>
                  ))}
                </ul>
              </div>
              <blockquote className="mt-5 rounded-2xl border-l-4 border-brand-400 bg-panel px-4 py-3 text-[14px] leading-relaxed text-ink italic">
                “{r.example}”
              </blockquote>
            </Card>
          </li>
        ))}
      </ol>

      <h2 className="mt-16 text-[28px] font-medium tracking-[-0.02em] text-ink">Applies to every script</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {GLOBAL_RULES.map((g) => (
          <Card key={g.key} className="p-5">
            <p className="text-[15px] font-medium text-ink">{g.name}</p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{g.detail}</p>
          </Card>
        ))}
      </div>

      <h2 className="mt-16 text-[28px] font-medium tracking-[-0.02em] text-ink">The full example, in order</h2>
      <p className="mt-2 text-[14px] text-muted">A 90-second script built from the examples above. [Brackets] are for you to fill in.</p>
      <Card className="mt-5 p-6 sm:p-7">
        <ol className="space-y-3">
          {SCRIPT_RULES.map((r) => (
            <li key={r.no} className="grid gap-1 sm:grid-cols-[150px_1fr]">
              <span className="text-[12.5px] font-medium text-subtle">
                {r.no}. {r.name}
              </span>
              <span className="text-[14.5px] leading-relaxed text-ink">{r.example}</span>
            </li>
          ))}
        </ol>
      </Card>

      <h2 className="mt-16 text-[28px] font-medium tracking-[-0.02em] text-ink">Platform cheat sheet</h2>
      <div className="mt-5 overflow-x-auto rounded-[22px] border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-[13.5px]">
          <thead className="bg-panel text-[12px] text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Platform</th>
              <th className="px-4 py-3 font-medium">Profile text</th>
              <th className="px-4 py-3 font-medium">Caption limit</th>
              <th className="px-4 py-3 font-medium">Hashtags</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(PLATFORMS) as PlatformId[]).map((id) => {
              const p = PLATFORMS[id];
              return (
                <tr key={id} className="border-t border-line align-top">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2 font-medium text-ink">
                      <PlatformGlyph platform={id} className="size-4 text-brand-500" /> {p.label}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {p.bioLabel}, {p.bioLimit} chars
                  </td>
                  <td className="px-4 py-3 text-ink-soft tabular-nums">{p.captionLimit.toLocaleString()} chars</td>
                  <td className="px-4 py-3 text-ink-soft">{p.hashtagAdvice}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-14 flex flex-wrap gap-3">
        <ButtonLink href="/studio" size="lg">
          Write a script with these rules <ArrowRight className="size-4" />
        </ButtonLink>
        <ButtonLink href="/checker" size="lg" variant="outline">
          Check my script
        </ButtonLink>
      </div>
    </div>
  );
}
