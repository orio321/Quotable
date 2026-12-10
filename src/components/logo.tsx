import { cx } from "./ui";

/** Quotable mark: a speech bubble holding a quotation mark. */
export function LogoMark({ className, strokeWidth = 2.2 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cx("text-brand-500", className)} aria-hidden>
      <path
        d="M5.5 3.5h13a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V17.5h-1A2.5 2.5 0 0 1 3 15V6a2.5 2.5 0 0 1 2.5-2.5Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M9 13.2c1.2-.5 1.8-1.4 1.8-2.6V8.3H8.3v2.3h1.4M14.4 13.2c1.2-.5 1.8-1.4 1.8-2.6V8.3h-2.5v2.3h1.4"
        stroke="currentColor"
        strokeWidth={strokeWidth * 0.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2", className)}>
      <LogoMark className="size-[22px]" />
      <span className="text-[17px] font-semibold tracking-[-0.02em] whitespace-nowrap text-ink">quotable</span>
    </span>
  );
}
