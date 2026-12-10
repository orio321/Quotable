import type { ReactNode } from "react";
import { Bot, Captions, Globe, MessageCircle, Mic, Quote, Search, Sparkles, Star, TrendingUp } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { FacebookGlyph, InstagramGlyph, LinkedInGlyph, TikTokGlyph, XGlyph, YouTubeGlyph } from "@/components/platform-icons";

const ic = "size-6";

/** 5 x 5 grid of faded tiles with the Quotable mark in the middle. */
const TILES: (ReactNode | null)[] = [
  null, <Search key="a" className={ic} />, <Quote key="b" className={ic} />, <Mic key="c" className={ic} />, null,
  <Globe key="d" className={ic} />, <YouTubeGlyph key="e" className={ic} />, <InstagramGlyph key="f" className={ic} />, <Bot key="g" className={ic} />, <Star key="h" className={ic} />,
  <Captions key="i" className={ic} />, <TikTokGlyph key="j" className={ic} />, "logo", <XGlyph key="k" className={ic} />, <MessageCircle key="l" className={ic} />,
  <TrendingUp key="m" className={ic} />, <LinkedInGlyph key="n" className={ic} />, <FacebookGlyph key="o" className={ic} />, <Sparkles key="p" className={ic} />, <Search key="q" className={ic} />,
  null, <Mic key="r" className={ic} />, <Globe key="s" className={ic} />, <Quote key="t" className={ic} />, null,
];

export function HeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-[440px]" aria-hidden>
      <div className="glow-brand absolute -inset-10 -z-10 rounded-full blur-2xl" />
      <div className="grid grid-cols-5 gap-3">
        {TILES.map((t, i) => {
          const row = Math.floor(i / 5);
          const col = i % 5;
          const dist = Math.hypot(row - 2, col - 2);
          if (t === "logo") {
            return (
              <div
                key={i}
                className="relative z-10 grid aspect-square scale-[1.35] place-items-center rounded-[20px] border border-white bg-white shadow-float"
              >
                <LogoMark className="size-10" strokeWidth={2} />
              </div>
            );
          }
          return (
            <div
              key={i}
              className="grid aspect-square place-items-center rounded-2xl border border-line/80 bg-white/80 text-[#b9b3ab]"
              style={{ opacity: t === null ? 0.25 : Math.max(0.28, 1 - dist * 0.28) }}
            >
              {t}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AnswerMock() {
  return (
    <div className="relative" aria-hidden>
      <div className="glow-brand absolute -inset-8 -z-10 rounded-[40px] blur-xl" />
      <div className="rounded-[22px] border border-line bg-white p-4 shadow-card">
        <div className="flex items-center gap-2 rounded-full border border-line px-4 py-2.5 shadow-soft">
          <span className="flex-1 truncate text-[13.5px] text-ink">how to add chapters to a youtube video</span>
          <Mic className="size-4 text-brand-500" />
          <Search className="size-4 text-brand-500" />
        </div>
        <div className="mt-3 flex gap-4 border-b border-line px-1 pb-2 text-[12px] text-muted">
          <span className="border-b-2 border-brand-500 pb-2 font-medium text-ink">AI answer</span>
          <span>Videos</span>
          <span>Short videos</span>
          <span>Forums</span>
        </div>
        <div className="mt-3 rounded-2xl bg-panel p-3.5">
          <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-brand-600">
            <Sparkles className="size-3.5" /> AI overview
          </p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink">
            Add three or more timestamps to the description, start the first at 0:00, and keep each chapter at least ten
            seconds long.
          </p>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2 py-1 text-[11px] text-ink-soft">
            <YouTubeGlyph className="size-3.5 text-brand-500" /> Your Channel · cited
          </span>
        </div>
        <div className="mt-3 flex gap-3 rounded-2xl border border-line p-3">
          <div className="grid h-14 w-24 shrink-0 place-items-center rounded-lg bg-ink">
            <YouTubeGlyph className="size-6 text-white" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-[#1a0dab]">How do you add chapters to a YouTube video?</p>
            <p className="text-[11.5px] text-muted">Your Channel · 1:32</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {["0:00 The question", "0:18 What breaks chapters?", "0:52 Quick FAQ"].map((k) => (
                <span key={k} className="rounded-md bg-panel px-1.5 py-0.5 text-[10.5px] text-ink-soft">
                  {k}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ScoreChartMock() {
  return (
    <div className="relative" aria-hidden>
      <div className="glow-brand absolute -inset-8 -z-10 rounded-[40px] blur-xl" />
      <div className="rounded-[22px] border border-line bg-white p-5 shadow-card">
        <p className="text-[11.5px] text-muted">AEO/GEO score as you fix</p>
        <svg viewBox="0 0 320 170" className="mt-2 w-full">
          <defs>
            <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#ff5a1f" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#ff5a1f" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[30, 70, 110, 150].map((y) => (
            <line key={y} x1="0" x2="320" y1={y} y2={y} stroke="#efebe6" strokeDasharray="3 4" />
          ))}
          <path d="M10 150 C 70 146, 90 120, 120 112 S 190 80, 210 72 S 280 30, 310 22 L 310 170 L 10 170 Z" fill="url(#area)" />
          <path d="M10 150 C 70 146, 90 120, 120 112 S 190 80, 210 72 S 280 30, 310 22" fill="none" stroke="#ff5a1f" strokeWidth="2.5" />
          {[
            [10, 150, "34", "Start"],
            [120, 112, "58", "Captions"],
            [210, 72, "74", "Descriptions"],
            [310, 22, "91", "Strong"],
          ].map(([x, y, v, l]) => (
            <g key={l as string}>
              <circle cx={x as number} cy={y as number} r="4.5" fill="#fff" stroke="#ff5a1f" strokeWidth="2.5" />
              <text x={(x as number) - (x === 310 ? 34 : -8)} y={(y as number) - 10} fontSize="11" fontWeight="600" fill="#121212">
                {v}
              </text>
              <text x={(x as number) - (x === 310 ? 34 : -8)} y={(y as number) + 2} fontSize="9" fill="#9b968f">
                {l}
              </text>
            </g>
          ))}
        </svg>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          {[
            ["12", "issues found"],
            ["9", "fixed in-app"],
            ["+57", "points"],
          ].map(([n, l]) => (
            <div key={l} className="rounded-xl bg-panel py-2">
              <p className="text-[16px] font-semibold tracking-tight text-ink">{n}</p>
              <p className="text-[11px] text-muted">{l}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
