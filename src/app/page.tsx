import Link from "next/link";
import {
  ArrowRight,
  Captions,
  CircleCheck,
  Clapperboard,
  Globe,
  ListChecks,
  MapPin,
  MousePointerClick,
  ScanSearch,
  Sparkles,
  Target,
  WandSparkles,
} from "lucide-react";
import { AnswerMock, HeroArt, ScoreChartMock } from "@/components/landing/hero-art";
import { PlatformGlyph } from "@/components/platform-icons";
import { ButtonLink, Card, Eyebrow, SectionTitle } from "@/components/ui";
import { FORMAT_LIST } from "@/lib/platforms";
import { SCRIPT_RULES } from "@/lib/playbook";

const FAQ = [
  {
    q: "What is AEO?",
    a: "AEO (Answer Engine Optimization) is shaping your content so Google, AI Overviews, voice assistants and YouTube search pick it as the direct answer to a question. In a video, that means saying the exact question first and the complete answer within 20 seconds.",
  },
  {
    q: "What is GEO?",
    a: "GEO (Generative Engine Optimization) is getting your brand named and cited inside answers from ChatGPT, Gemini, Perplexity and Copilot. Real names, exact numbers, spoken sources and repeated brand mentions are what get you cited.",
  },
  {
    q: "Do I need a script, keywords or data to start?",
    a: "No. Paste one line about your video idea. Quotable finds the search question behind it and writes the script, titles, description, tags and checklist. Add your own facts if you have them, and the numbers come from those.",
  },
  {
    q: "Which platforms does it support?",
    a: "Scripts and captions for YouTube videos and Shorts, Instagram Reels, TikTok, Facebook, X and LinkedIn. The channel audit reads YouTube channels automatically and audits other profiles from a link plus a quick snapshot.",
  },
  {
    q: "Can it fix my YouTube channel directly?",
    a: "Yes. Connect your YouTube account and titles, descriptions, tags, channel description, keywords, country and language fixes publish to YouTube with one click from the audit. Nothing changes until you press Apply.",
  },
  {
    q: "Is it free?",
    a: "The app is open source. You run it with your own Anthropic API key for AI writing and an optional free YouTube Data API key. Without keys it still works in template mode.",
  },
];

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-14 pb-20 md:grid-cols-[1.05fr_1fr] md:pt-20">
          <div className="animate-fade-up">
            <Eyebrow>Built on the 8 AEO & GEO script rules</Eyebrow>
            <p className="mt-6 text-[22px] font-medium tracking-[-0.02em] text-ink">Paste one idea and</p>
            <h1 className="mt-1 text-[48px] leading-[1.02] font-medium tracking-[-0.045em] text-ink sm:text-[62px]">
              Get your video quoted
              <br />
              <span className="text-brand-500">everywhere</span>
            </h1>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-[13.5px] text-ink-soft">
              {[
                [<ListChecks key="i" className="size-4" />, "AEO script"],
                [<Globe key="g" className="size-4" />, "GEO signals"],
                [<MousePointerClick key="m" className="size-4" />, "Click-to-fix audit"],
              ].map(([icon, label]) => (
                <span key={label as string} className="flex items-center gap-2">
                  <span className="grid size-7 place-items-center rounded-lg border border-line bg-white text-brand-500 shadow-soft">{icon}</span>
                  {label}
                </span>
              ))}
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <ButtonLink href="/studio" size="lg">
                Turn an idea into a script <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/audit" size="lg" variant="ghost">
                Audit my channel
              </ButtonLink>
            </div>
          </div>
          <HeroArt />
        </div>
      </section>

      {/* Answer presence */}
      <section className="mx-auto max-w-6xl px-5">
        <Card className="grid items-center gap-12 overflow-hidden p-8 sm:p-12 md:grid-cols-2">
          <div>
            <SectionTitle
              title={
                <>
                  Be the answer,
                  <br />
                  not a link
                </>
              }
              sub="Answer engines quote whoever answers first, clearly, with real names and numbers. Every script follows that order, so the transcript of your video is the answer."
            />
            <ul className="mt-7 space-y-3.5 text-[14px] text-ink-soft">
              {[
                [<Target key="t" className="size-4" />, "The exact question in the first five seconds"],
                [<Sparkles key="s" className="size-4" />, "A complete “Short answer” with the number in it"],
                [<Captions key="c" className="size-4" />, "Chapters, a rapid FAQ and spoken sources engines can lift"],
              ].map(([icon, text]) => (
                <li key={text as string} className="flex items-center gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">{icon}</span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <AnswerMock />
        </Card>
      </section>

      {/* Audit */}
      <section className="mx-auto mt-6 max-w-6xl px-5">
        <Card className="grid items-center gap-12 overflow-hidden p-8 sm:p-12 md:grid-cols-2">
          <div className="order-2 md:order-1">
            <ScoreChartMock />
          </div>
          <div className="order-1 md:order-2">
            <SectionTitle
              title={
                <>
                  Find every mistake.
                  <br />
                  Fix it right there.
                </>
              }
              sub="Paste your channel link. The audit checks captions, titles, descriptions, chapters, bio, brand and hashtags against the same rules. Click any issue, get the fixed version, and publish it. You never leave the page."
            />
            <div className="mt-7 flex flex-wrap gap-2">
              <ButtonLink href="/audit" variant="dark">
                Audit a channel <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/checker" variant="outline">
                Check a script
              </ButtonLink>
            </div>
          </div>
        </Card>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
        <SectionTitle title="How it works" sub="Three tools that share one playbook." />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: <WandSparkles className="size-5" />,
              title: "1. Paste your idea",
              text: "One line is enough. Choose where you'll post, the length, the language and your brand. Studio finds the one query behind the idea.",
              href: "/studio",
              cta: "Script Studio",
            },
            {
              icon: <Clapperboard className="size-5" />,
              title: "2. Get the full pack",
              text: "An 8-rule script with timings, a fact sheet to verify, titles, an answer-first description, tags, hashtags, thumbnail text, repurposed captions and a checklist.",
              href: "/studio",
              cta: "See an example",
            },
            {
              icon: <ScanSearch className="size-5" />,
              title: "3. Audit & fix",
              text: "Score any script or channel. Every problem is clickable, and the fix is written and applied in place.",
              href: "/audit",
              cta: "Channel Audit",
            },
          ].map((s) => (
            <Card key={s.title} className="flex flex-col p-6">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600">{s.icon}</span>
              <h3 className="mt-5 text-[18px] font-medium tracking-[-0.01em] text-ink">{s.title}</h3>
              <p className="mt-2 flex-1 text-[14px] leading-relaxed text-muted">{s.text}</p>
              <Link href={s.href} className="mt-5 inline-flex items-center gap-1 text-[13.5px] font-medium text-brand-600 hover:text-brand-700">
                {s.cta} <ArrowRight className="size-3.5" />
              </Link>
            </Card>
          ))}
        </div>
      </section>

      {/* Rules */}
      <section className="mx-auto mt-24 max-w-6xl px-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle title="The 8 script rules" sub="In this order, in every long video. Reels keep rules 1, 2, 5 and 8." />
          <ButtonLink href="/playbook" variant="outline">
            Read the playbook <ArrowRight className="size-4" />
          </ButtonLink>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SCRIPT_RULES.map((r) => (
            <Card key={r.no} className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[30px] leading-none font-medium tracking-tight text-brand-500 tabular-nums">{r.no}</span>
                <span className="flex gap-1">
                  {r.timing ? <span className="rounded-full bg-panel px-2 py-0.5 text-[11px] text-muted">{r.timing}</span> : null}
                  <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] text-white">{r.engine}</span>
                </span>
              </div>
              <h3 className="mt-4 text-[15px] font-medium text-ink">{r.name}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{r.summary}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Platforms */}
      <section className="mx-auto mt-24 max-w-6xl px-5">
        <Card className="glow-brand-soft flex flex-col items-center gap-6 p-8 text-center sm:p-10">
          <p className="text-[13px] font-medium text-muted">Write once, publish everywhere</p>
          <div className="flex flex-wrap justify-center gap-2">
            {FORMAT_LIST.map((f) => (
              <span key={f.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-[13px] text-ink shadow-soft">
                <PlatformGlyph platform={f.platform} className="size-4 text-brand-500" />
                {f.label}
              </span>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-[13px] text-muted">
            <MapPin className="size-3.5 text-brand-500" /> Local answers built in: add your city or country and the script targets local searches.
          </p>
        </Card>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto mt-24 max-w-3xl scroll-mt-24 px-5">
        <SectionTitle title="Questions, answered first" />
        <div className="mt-8 divide-y divide-line rounded-[22px] border border-line bg-white">
          {FAQ.map((f) => (
            <details key={f.q} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15.5px] font-medium text-ink">
                {f.q}
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-panel text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-[14px] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto mt-24 max-w-6xl px-5">
        <div className="relative overflow-hidden rounded-[28px] bg-ink px-8 py-14 text-center sm:px-14">
          <div className="glow-brand absolute inset-0 opacity-60" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-[32px] leading-tight font-medium tracking-[-0.03em] text-white sm:text-[42px]">
              One idea. One query. <span className="text-brand-300">An answer people find for years.</span>
            </h2>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/studio" size="lg" variant="brand">
                Start with an idea <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="/audit" size="lg" variant="outline" className="border-white">
                <CircleCheck className="size-4" /> Audit my channel
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
