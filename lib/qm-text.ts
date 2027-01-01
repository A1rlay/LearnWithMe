const TRAILING_STOPS = /[.!?\u2026]+$/;
const ENDS_IN_STOP = /[.!?\u2026]$/;

export function normalizeTyped(s: string): string {
  return s
    .normalize("NFC")
    .replace(/[\u2019\u2018\u02BC]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function isTypedCorrect(expected: string, got: unknown): boolean {
  if (typeof got !== "string") return false;
  const want = normalizeTyped(expected);
  let have = normalizeTyped(got);
  if (!ENDS_IN_STOP.test(want)) have = have.replace(TRAILING_STOPS, "").trim();
  return have !== "" && have === want;
}

function hash32(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function seededRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffledOrder(items: readonly string[], seed: string): number[] {
  const order = items.map((_, i) => i);
  const rand = seededRandom(hash32(seed));
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const unchanged = order.every((idx, pos) => items[idx] === items[pos]);
  return unchanged && order.length > 0 ? [...order.slice(1), order[0]] : order;
}

export function scrambleWord(word: string): string {
  const letters = Array.from(word);
  return shuffledOrder(letters, word)
    .map((i) => letters[i])
    .join("");
}
