import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { CircleCheck, CircleX, Minus, TriangleExclamationPoint } from "lucide-react";
import type { CheckStatus } from "@/lib/lint";

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

/* ------------------------------------------------------------------ Buttons */

type Variant = "dark" | "brand" | "outline" | "ghost" | "soft";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,box-shadow,transform,color] active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas";
const variants: Record<Variant, string> = {
  dark: "bg-ink text-white hover:bg-ink-soft shadow-soft",
  brand: "bg-brand-500 text-white hover:bg-brand-600 shadow-[0_8px_20px_-10px_rgb(255_90_31/0.8)]",
  outline: "border border-line-strong bg-white text-ink hover:bg-panel",
  ghost: "text-ink hover:bg-black/[.05]",
  soft: "bg-brand-50 text-brand-700 hover:bg-brand-100",
};
const sizes: Record<Size, string> = {
  sm: "h-8 rounded-lg px-3 text-[13px]",
  md: "h-10 rounded-[10px] px-4 text-sm",
  lg: "h-12 rounded-xl px-5 text-[15px]",
};

export function buttonClass(variant: Variant = "dark", size: Size = "md", className?: string) {
  return cx(base, variants[variant], sizes[size], className);
}

export function Button({
  variant = "dark",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  variant = "dark",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/* ------------------------------------------------------------------ Surfaces */

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("rounded-[22px] border border-line bg-white shadow-card", className)} {...props} />;
}

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "neutral" | "brand" | "good" | "warn" | "bad" | "ink";
  className?: string;
  children: ReactNode;
}) {
  const tones = {
    neutral: "bg-panel text-muted border-line",
    brand: "bg-brand-50 text-brand-700 border-brand-100",
    good: "bg-good-soft text-good border-green-100",
    warn: "bg-warn-soft text-warn border-amber-100",
    bad: "bg-bad-soft text-bad border-red-100",
    ink: "bg-ink text-white border-ink",
  } as const;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11.5px] font-medium leading-5 whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx("flex items-center gap-1.5 text-[13px] font-medium text-ink", className)}>
      <span className="text-brand-500" aria-hidden>
        ✱
      </span>
      {children}
    </p>
  );
}

export function SectionTitle({ title, sub, className }: { title: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 className="text-[34px] leading-[1.05] font-medium tracking-[-0.03em] text-ink sm:text-[44px]">{title}</h2>
      {sub ? <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">{sub}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ Form */

export const inputClass =
  "w-full rounded-xl border border-line-strong bg-white px-3.5 py-2.5 text-[14px] text-ink placeholder:text-subtle shadow-soft outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100";

export function Label({ children, hint, htmlFor }: { children: ReactNode; hint?: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px] font-medium text-ink">
      <span>{children}</span>
      {hint ? <span className="text-[12px] font-normal text-subtle">{hint}</span> : null}
    </label>
  );
}

/* ------------------------------------------------------------------ Status */

export function StatusIcon({ status, className }: { status: CheckStatus; className?: string }) {
  const cls = cx("size-[18px] shrink-0", className);
  if (status === "pass") return <CircleCheck className={cx(cls, "text-good")} aria-label="Pass" />;
  if (status === "warn") return <TriangleExclamationPoint className={cx(cls, "text-warn")} aria-label="Needs work" />;
  if (status === "fail") return <CircleX className={cx(cls, "text-bad")} aria-label="Missing" />;
  return <Minus className={cx(cls, "text-subtle")} aria-label="Not needed" />;
}

export function scoreTone(score: number): { stroke: string; text: string; label: string } {
  if (score >= 80) return { stroke: "#16a34a", text: "text-good", label: "Strong" };
  if (score >= 55) return { stroke: "#ff5a1f", text: "text-brand-600", label: "Getting there" };
  return { stroke: "#dc2626", text: "text-bad", label: "Needs work" };
}

export function ScoreRing({
  score,
  size = 112,
  stroke = 10,
  label,
  sub,
}: {
  score: number;
  size?: number;
  stroke?: number;
  label?: string;
  sub?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, score));
  const tone = scoreTone(clamped);
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#efebe6" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone.stroke}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped / 100)}
          style={{ transition: "stroke-dashoffset 600ms cubic-bezier(.2,.7,.2,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-[28px] leading-none font-semibold tracking-tight tabular-nums" style={{ fontSize: size * 0.26 }}>
            {clamped}
          </div>
          {label ? <div className="mt-1 text-[11px] font-medium text-muted">{label}</div> : null}
          {sub ? <div className="text-[10.5px] text-subtle">{sub}</div> : null}
        </div>
      </div>
    </div>
  );
}

export function Meter({ value, className }: { value: number | null; className?: string }) {
  const v = value ?? 0;
  const tone = scoreTone(v);
  return (
    <div className={cx("h-1.5 w-full overflow-hidden rounded-full bg-[#efebe6]", className)}>
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${value === null ? 0 : v}%`, background: tone.stroke }}
      />
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md border border-line-strong bg-white px-1.5 py-0.5 font-mono text-[11px] text-muted shadow-soft">
      {children}
    </kbd>
  );
}
