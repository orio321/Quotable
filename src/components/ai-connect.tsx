"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, ExternalLink, KeyRound, LoaderCircle, Sparkles, X } from "lucide-react";
import { USER_KEY_HEADER, maskKey, onOpenAIDialog, openAIDialog, saveUserKey, useUserKey } from "@/lib/ai-key";
import { useStatus } from "./client-ui";
import { Button, cx, inputClass } from "./ui";

/** Header pill: shows whether AI writing is on, and opens the connect dialog. */
export function AIStatusButton({ className }: { className?: string }) {
  const userKey = useUserKey();
  const [status] = useStatus();
  const on = Boolean(userKey) || Boolean(status?.ai);
  return (
    <button
      type="button"
      onClick={openAIDialog}
      className={cx(
        "inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-medium whitespace-nowrap transition",
        on ? "border-green-100 bg-good-soft text-good hover:bg-green-100/60" : "border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100",
        className,
      )}
    >
      {on ? <span className="size-1.5 rounded-full bg-good" /> : <Sparkles className="size-3.5" />}
      {on ? "AI on" : "Connect AI"}
    </button>
  );
}

/** Rendered once (in the header). Any component can open it with openAIDialog(). */
export function AIConnectDialog() {
  const [open, setOpen] = useState(false);
  const userKey = useUserKey();
  const [status, reload] = useStatus();
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(
    () =>
      onOpenAIDialog(() => {
        setOpen(true);
        setError(null);
        setSaved(false);
        setValue("");
        reload();
      }),
    [reload],
  );

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function connect() {
    const key = value.trim();
    if (!key) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/verify", { method: "POST", headers: { [USER_KEY_HEADER]: key } });
      const body = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !body.ok) throw new Error(body.error ?? "That key didn't work.");
      saveUserKey(key);
      setValue("");
      setSaved(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;
  const serverAI = Boolean(status?.ai);

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="ai-title">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
      <div className="relative w-full max-w-[480px] animate-fade-up rounded-[22px] border border-line bg-white p-6 shadow-2xl">
        <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="absolute top-4 right-4 rounded-lg p-1 text-muted hover:bg-panel hover:text-ink">
          <X className="size-4" />
        </button>
        <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
          <KeyRound className="size-5" />
        </span>
        <h2 id="ai-title" className="mt-4 text-[20px] font-medium tracking-[-0.01em] text-ink">
          Connect AI for full scripts
        </h2>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
          Without AI, Studio gives you a fill-in-the-blanks draft. With AI (Claude), it writes the <strong className="font-medium text-ink">complete script</strong>, titles,
          description and tags from your one-line idea, in English, Hinglish, Hindi and more. AI fixes work in the
          Checker and Audit too.
        </p>

        {userKey ? (
          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-green-100 bg-good-soft px-4 py-3">
            <CircleCheck className="size-5 shrink-0 text-good" />
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-medium text-ink">{saved ? "Connected! You're ready to go." : "Your key is connected"}</p>
              <p className="truncate font-mono text-[12px] text-muted">{maskKey(userKey)}</p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => saveUserKey("")}>
              Remove
            </Button>
          </div>
        ) : serverAI ? (
          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-green-100 bg-good-soft px-4 py-3 text-[13.5px] text-ink">
            <CircleCheck className="size-5 shrink-0 text-good" />
            AI is already set up on this server. You can still add your own key below.
          </div>
        ) : null}

        {!userKey ? (
          <form
            className="mt-5"
            onSubmit={(e) => {
              e.preventDefault();
              connect();
            }}
          >
            <label htmlFor="ai-key" className="mb-1.5 block text-[13px] font-medium text-ink">
              Your Anthropic API key
            </label>
            <input
              ref={inputRef}
              id="ai-key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="sk-ant-…"
              className={cx(inputClass, "font-mono text-[13px]")}
            />
            {error ? (
              <p role="alert" className="mt-2 rounded-lg bg-bad-soft px-3 py-2 text-[12.5px] text-bad">
                {error}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button type="submit" variant="brand" disabled={busy || !value.trim()}>
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                {busy ? "Checking…" : "Connect"}
              </Button>
              <a
                href="https://platform.claude.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2 text-[13px] font-medium text-brand-600 hover:text-brand-700"
              >
                Get a key <ExternalLink className="size-3" />
              </a>
            </div>
          </form>
        ) : (
          <div className="mt-5 flex justify-end">
            <Button variant="dark" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        )}

        <p className="mt-5 border-t border-line pt-4 text-[12px] leading-relaxed text-subtle">
          Your key stays in this browser only. It&apos;s sent to this app&apos;s server just to call Claude, and is never saved there.
          Usage is billed to your Anthropic account. Running your own copy? You can put <code className="font-mono">ANTHROPIC_API_KEY</code> in{" "}
          <code className="font-mono">.env.local</code> instead.
        </p>
      </div>
    </div>
  );
}
