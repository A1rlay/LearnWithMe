import Link from "next/link";
import type { ReactNode } from "react";

/** Optional public contact; when unset, pages point people to the in-app Report button. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || null;

export const MIN_AGE = 13;

export function LegalPage({ eyebrow, title, updated, intro, children }: { eyebrow: string; title: string; updated: string; intro: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-24 pt-12 sm:px-6">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 font-display text-5xl leading-tight text-fg">{title}</h1>
      <p className="mt-2 text-xs text-subtle">Last updated {updated}</p>
      <p className="mt-6 text-base text-muted">{intro}</p>
      <div className="mt-10 flex flex-col gap-10">{children}</div>
      <p className="mt-12 border-t border-line pt-6 text-sm text-muted">
        Questions? <Contact />
      </p>
    </main>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 text-sm leading-relaxed text-fg">
      <h2 id={id} className="text-lg font-semibold text-fg">{title}</h2>
      {children}
    </section>
  );
}

export function List({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-subtle">{children}</ul>;
}

export function Contact() {
  return CONTACT_EMAIL ? (
    <>Write to <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent-text hover:underline">{CONTACT_EMAIL}</a>.</>
  ) : (
    <>Use the <span className="font-medium text-fg">Report</span> button on any profile or message, and an admin will see it in Studio.</>
  );
}

export function FooterLinks() {
  return (
    <footer className="border-t border-line pb-20 sm:pb-0">
      <nav aria-label="Legal" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-6 text-xs text-subtle sm:px-6">
        <span>Learn With Me</span>
        <Link href="/rules" className="hover:text-fg">Community rules</Link>
        <Link href="/privacy" className="hover:text-fg">Privacy</Link>
      </nav>
    </footer>
  );
}
