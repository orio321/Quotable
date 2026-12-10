"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { PlatformGlyph } from "@/components/platform-icons";
import { Button, Card, Label, cx, inputClass } from "@/components/ui";
import type { ChannelSnapshot } from "@/lib/audit/types";
import { PLATFORMS, type PlatformId } from "@/lib/platforms";

export function ManualSnapshotForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial: Partial<ChannelSnapshot> & { platform: PlatformId };
  onSubmit: (s: ChannelSnapshot) => void;
  onCancel: () => void;
}) {
  const [platform, setPlatform] = useState<PlatformId>(initial.platform);
  const [name, setName] = useState(initial.name ?? "");
  const [handle, setHandle] = useState(initial.handle ?? "");
  const [bio, setBio] = useState(initial.description ?? "");
  const [website, setWebsite] = useState(initial.website ?? "");
  const [location, setLocation] = useState(initial.location ?? "");
  const [posts, setPosts] = useState("");
  const p = PLATFORMS[platform];
  const isYouTube = platform === "youtube";

  function submit() {
    const blocks = posts
      .split(/^\s*-{3,}\s*$/m)
      .map((b) => b.trim())
      .filter(Boolean)
      .slice(0, 30);
    const now = new Date().toISOString();
    onSubmit({
      platform,
      source: initial.source === "public-page" ? "public-page" : "manual",
      url: initial.url ?? "",
      handle: handle || undefined,
      name: name.trim(),
      description: bio.trim(),
      avatar: initial.avatar,
      website: website.trim() || undefined,
      location: location.trim() || undefined,
      country: isYouTube ? initial.country : undefined,
      keywords: isYouTube ? initial.keywords : undefined,
      defaultLanguage: isYouTube ? initial.defaultLanguage : undefined,
      stats: initial.stats,
      fetchedAt: now,
      posts: blocks.map((b, i) => {
        if (isYouTube) {
          const [title, ...rest] = b.split("\n");
          return { id: `m${i + 1}`, title: title.trim(), description: rest.join("\n").trim(), tags: [] };
        }
        return { id: `m${i + 1}`, title: "", description: b, tags: [] };
      }),
      notes: initial.notes,
    });
  }

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-[18px] font-medium tracking-[-0.01em] text-ink">Complete your profile snapshot</h2>
      {initial.notes?.length ? <p className="mt-1 text-[13px] text-muted">{initial.notes[0]}</p> : null}

      <div className="mt-5">
        <Label>Platform</Label>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(PLATFORMS) as PlatformId[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={platform === id}
              onClick={() => setPlatform(id)}
              className={cx(
                "inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-[13px] font-medium transition",
                platform === id ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink hover:border-subtle",
              )}
            >
              <PlatformGlyph platform={id} className="size-4" />
              {PLATFORMS[id].label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="m-name">{isYouTube ? "Channel name" : "Name field"}</Label>
          <input id="m-name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Riya Sharma | Money tips" />
        </div>
        <div>
          <Label htmlFor="m-handle">Handle</Label>
          <input id="m-handle" value={handle} onChange={(e) => setHandle(e.target.value)} className={inputClass} placeholder="@yourhandle" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="m-bio" hint={`${bio.length} / ${p.bioLimit}`}>
            {p.bioLabel}
          </Label>
          <textarea id="m-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className={cx(inputClass, "resize-y")} placeholder="Paste your bio exactly as it appears" />
        </div>
        <div>
          <Label htmlFor="m-web">Website / link</Label>
          <input id="m-web" value={website} onChange={(e) => setWebsite(e.target.value)} className={inputClass} placeholder="yourbrand.com" />
        </div>
        <div>
          <Label htmlFor="m-loc">Location</Label>
          <input id="m-loc" value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass} placeholder="Pune, India" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="m-posts" hint="Separate posts with a line of ---">
            {isYouTube ? "Recent videos (first line = title, then description)" : "Recent captions"}
          </Label>
          <textarea
            id="m-posts"
            rows={8}
            value={posts}
            onChange={(e) => setPosts(e.target.value)}
            className={cx(inputClass, "resize-y font-mono text-[12.5px]")}
            placeholder={
              isYouTube
                ? "How to start a SIP in 2026\nShort answer: …\n---\nMy honest thoughts on…\nSubscribe for more!"
                : "Is a cloud kitchen profitable in Pune?\nShort answer: …\n#cloudkitchen #pune\n---\nNext caption…"
            }
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="dark" onClick={submit} disabled={!name.trim() && !bio.trim()}>
          Run audit <ArrowRight className="size-4" />
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </Card>
  );
}
