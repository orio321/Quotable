"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy, Download } from "lucide-react";
import { openAIDialog, useUserKey } from "@/lib/ai-key";
import { Button, cx } from "./ui";

export function CopyButton({
  text,
  label = "Copy",
  size = "sm",
  variant = "outline",
  className,
}: {
  text: string;
  label?: string;
  size?: "sm" | "md";
  variant?: "outline" | "ghost" | "dark" | "soft";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return (
    <Button
      size={size}
      variant={variant}
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setCopied(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1600);
      }}
      aria-live="polite"
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : label}
    </Button>
  );
}

export function downloadText(filename: string, text: string, type = "text/plain") {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DownloadButton({
  filename,
  text,
  label,
  type,
  variant = "outline",
  size = "sm",
}: {
  filename: string;
  text: string;
  label: string;
  type?: string;
  variant?: "outline" | "ghost" | "dark" | "soft";
  size?: "sm" | "md";
}) {
  return (
    <Button size={size} variant={variant} onClick={() => downloadText(filename, text, type)}>
      <Download className="size-3.5" />
      {label}
    </Button>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; title?: string }[];
  className?: string;
  ariaLabel: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cx("flex flex-wrap gap-1.5", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cx(
              "inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-medium transition",
              active
                ? "border-ink bg-ink text-white shadow-soft"
                : "border-line-strong bg-white text-ink hover:border-subtle",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** useState that persists to localStorage (read after mount to avoid hydration mismatch). */
export function usePersistentState<T>(key: string, initial: T): [T, (v: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from storage once after mount
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      /* ignore corrupt storage */
    }
    setLoaded(true);
  }, [key]);
  const set = useCallback(
    (v: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const next = typeof v === "function" ? (v as (p: T) => T)(prev) : v;
        try {
          window.localStorage.setItem(key, JSON.stringify(next));
        } catch {
          /* storage full or blocked */
        }
        return next;
      });
    },
    [key],
  );
  return [value, set, loaded];
}

export type StatusInfo = {
  ai: boolean;
  model: string | null;
  youtubeApi: boolean;
  youtubeOAuth: boolean;
  youtube: { channelId: string; title: string } | null;
};

/* One shared /api/status request for every component on the page. */
let statusInflight: Promise<StatusInfo> | null = null;
const statusListeners = new Set<(s: StatusInfo) => void>();
const OFFLINE: StatusInfo = { ai: false, model: null, youtubeApi: false, youtubeOAuth: false, youtube: null };

function fetchStatus(force = false): Promise<StatusInfo> {
  if (statusInflight && !force) return statusInflight;
  statusInflight = fetch("/api/status", { cache: "no-store" })
    .then((r) => r.json() as Promise<StatusInfo>)
    .catch(() => OFFLINE)
    .then((s) => {
      statusListeners.forEach((l) => l(s));
      return s;
    });
  return statusInflight;
}

export function useStatus(): [StatusInfo | null, () => void] {
  // Always start empty so the first client render matches the server HTML;
  // the shared cache fills it right after mount.
  const [status, setStatus] = useState<StatusInfo | null>(null);
  useEffect(() => {
    statusListeners.add(setStatus);
    fetchStatus().then(setStatus);
    return () => {
      statusListeners.delete(setStatus);
    };
  }, []);
  const reload = useCallback(() => {
    fetchStatus(true);
  }, []);
  return [status, reload];
}

/** True when AI writing is available: the user's own key or the server's. */
export function useAIReady(): { ready: boolean; loading: boolean } {
  const [status] = useStatus();
  const userKey = useUserKey();
  return { ready: Boolean(userKey) || Boolean(status?.ai), loading: !status && !userKey };
}

export function ModeBadge({ status }: { status: StatusInfo | null }) {
  const userKey = useUserKey();
  if (!status && !userKey) return <span className="inline-block h-6 w-24 shrink-0 animate-pulse rounded-full bg-line" />;
  const on = Boolean(userKey) || Boolean(status?.ai);
  return on ? (
    <button
      type="button"
      onClick={openAIDialog}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-green-100 bg-good-soft px-2.5 py-1 text-[12px] font-medium whitespace-nowrap text-good"
    >
      <span className="size-1.5 rounded-full bg-good" /> AI connected
    </button>
  ) : (
    <button
      type="button"
      onClick={openAIDialog}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-warn-soft px-2.5 py-1 text-[12px] font-medium whitespace-nowrap text-warn hover:bg-amber-100"
      title="Connect AI to get complete scripts and AI fixes"
    >
      <span className="size-1.5 rounded-full bg-warn" /> Template mode · Connect AI
    </button>
  );
}
