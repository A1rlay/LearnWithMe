/** Initials avatar. */
export function Avatar({ name, username, size = 40, mine = false, buddy = false }: { name: string; username: string; size?: number; mine?: boolean; buddy?: boolean }) {
  const initials =
    name
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || username.slice(0, 2).toUpperCase();
  const face = mine
    ? { background: "var(--lwm-accent)", color: "var(--lwm-on-accent)" }
    : buddy
      ? { background: "var(--lwm-buddy)", color: "var(--lwm-canvas)" }
      : { background: "var(--lwm-surface-3)", color: "var(--lwm-fg)" };
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        ...face,
      }}
    >
      {initials}
    </span>
  );
}
