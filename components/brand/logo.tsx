/** Two overlapping circles: you, and the person you learn with. */
export function LogoMark({ size = 27 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 27 27" aria-hidden="true">
      <path d="M13 2A11.5 11.5 0 0 0 13 25A15 15 0 0 1 13 2z" fill="var(--lwm-series-now)" />
      <path d="M16 5.5A9 9 0 0 1 16 21.5A12 12 0 0 0 16 5.5z" fill="var(--lwm-buddy)" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="text-lg font-semibold tracking-[-0.01em] text-fg wide:text-xl">Learn with me</span>
    </span>
  );
}
