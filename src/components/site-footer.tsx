import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
            Turn one idea into a script that Google, AI Overviews, ChatGPT and Perplexity pick up. Then fix your channel
            without leaving the page.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-14 gap-y-2 text-[13.5px]">
          <p className="col-span-1 mb-1 text-[12px] font-medium tracking-wide text-subtle uppercase">Product</p>
          <p className="col-span-1 mb-1 text-[12px] font-medium tracking-wide text-subtle uppercase">Learn</p>
          <Link href="/studio" className="text-ink-soft hover:text-ink">Script Studio</Link>
          <Link href="/playbook" className="text-ink-soft hover:text-ink">The 8 script rules</Link>
          <Link href="/checker" className="text-ink-soft hover:text-ink">Script Checker</Link>
          <Link href="/#faq" className="text-ink-soft hover:text-ink">FAQ</Link>
          <Link href="/audit" className="text-ink-soft hover:text-ink">Channel Audit</Link>
          <Link href="/#how" className="text-ink-soft hover:text-ink">How it works</Link>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-6xl px-5 py-5 text-[12.5px] text-subtle">
          Quotable · Open source · Platform names belong to their owners.
        </p>
      </div>
    </footer>
  );
}
