/** Small maths shared by every drawing. Seeded, so a picture is the same on every visit. */
export const { min, max, abs, floor, sqrt, exp, log, sin, cos, pow, PI, hypot, sign, ceil, round } = Math;

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Random numbers from 0 to 1, always the same row for the same seed. */
export function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 1 | s);
    s ^= s + Math.imul(s ^ (s >>> 7), 61 | s);
    return ((s ^ (s >>> 14)) >>> 0) / 4294967296;
  };
}

const first = random(7);
export const GRID = Float32Array.from({ length: 65536 }, first);

export function noise(x: number, y: number): number {
  const i = floor(x), j = floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = (i & 255) | ((j & 255) << 8), b = ((i + 1) & 255) | ((j & 255) << 8);
  const c = (i & 255) | (((j + 1) & 255) << 8), d = ((i + 1) & 255) | (((j + 1) & 255) << 8);
  return (GRID[a] * (1 - u) + GRID[b] * u) * (1 - v) + (GRID[c] * (1 - u) + GRID[d] * u) * v;
}

export function fbm(x: number, y: number, octaves = 3): number {
  let s = 0, a = 0.5, t = 0;
  for (let o = octaves; o > 0; o--) {
    s += noise(x, y) * a;
    t += a;
    a *= 0.5;
    x = x * 2.03 + 17;
    y = y * 2.03 + 9;
  }
  return s / t;
}

/** Same width as the header switch and the CSS: from here up there is room for the wide layout. */
export const WIDE = "(min-width: 1240px)";
export const isWide = () => matchMedia(WIDE).matches;
export const isCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Long drawing work is cut into pieces of 8 ms, so a tap is answered while the land is painted. */
export class Stopped extends Error {}
export type Clock = { rest: () => Promise<void> | null; stop: () => void };
export function clock(): Clock {
  let stopped = false, since = performance.now();
  return {
    stop: () => {
      stopped = true;
    },
    rest: () => {
      if (stopped) throw new Stopped();
      if (performance.now() - since < 8) return null;
      return new Promise((done, fail) =>
        setTimeout(() => {
          since = performance.now();
          if (stopped) fail(new Stopped());
          else done();
        }),
      );
    },
  };
}
