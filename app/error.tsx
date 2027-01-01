"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 pb-24 pt-12 wide:pt-16">
      <h1 className="font-display text-4xl leading-[1.05] text-fg wide:text-5xl">Something went wrong.</h1>
      <p className="max-w-xl text-lg text-muted">Your work is safe. Try again in a moment.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="btn btn-primary px-6 py-3">Try again</button>
        <Link href="/" className="btn btn-ghost px-6 py-3">Go to Today</Link>
      </div>
    </main>
  );
}
