"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { AIConnectDialog, AIStatusButton } from "./ai-connect";
import { Logo } from "./logo";
import { ButtonLink, cx } from "./ui";

export const NAV = [
  { href: "/studio", label: "Script Studio" },
  { href: "/checker", label: "Script Checker" },
  { href: "/audit", label: "Channel Audit" },
  { href: "/playbook", label: "Playbook" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
        <Link href="/" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400" aria-label="Quotable home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "rounded-lg px-3 py-2 text-[13.5px] whitespace-nowrap transition",
                  active ? "bg-white font-medium text-ink shadow-soft" : "text-ink-soft hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <AIStatusButton />
          <ButtonLink href="/studio" size="sm" className="h-9 px-4">
            Start creating <ArrowRight className="size-3.5" />
          </ButtonLink>
        </div>

        <AIStatusButton className="ml-auto lg:hidden" />
        <button
          type="button"
          className="grid size-10 place-items-center rounded-lg text-ink hover:bg-black/5 lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open ? (
        <nav className="border-t border-line bg-canvas px-5 pb-4 lg:hidden" aria-label="Mobile">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cx("block rounded-lg px-2 py-3 text-[15px]", pathname === item.href ? "font-medium text-ink" : "text-ink-soft")}
            >
              {item.label}
            </Link>
          ))}
          <ButtonLink href="/studio" className="mt-2 w-full" onClick={() => setOpen(false)}>
            Start creating <ArrowRight className="size-4" />
          </ButtonLink>
        </nav>
      ) : null}
    </header>
    {/* Outside the header: its backdrop-blur would trap position:fixed children. */}
    <AIConnectDialog />
    </>
  );
}
