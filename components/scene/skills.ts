/** Skills: a burning lamp stands where you are now, a dark one where you were 30 days ago. */
import { lamp } from "./figures";
import { min, noise, sin } from "./maths";

function open(cv: HTMLCanvasElement): { g: CanvasRenderingContext2D; w: number; h: number } | null {
  const r = min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight, g = cv.getContext("2d");
  if (!g || w === 0) return null;
  cv.width = w * r;
  cv.height = h * r;
  g.scale(r, r);
  return { g, w, h };
}

/** The canvas is 80 px wider than the road on each side, and 60 px taller above it, so the glow is not cut. */
export function paintRoad(cv: HTMLCanvasElement, { now, then, index }: { now: number; then: number | null; index: number }): void {
  const c = open(cv);
  if (!c) return;
  const { g, h } = c, w = c.w - 160, x1 = (w * now) / 100, up = (x: number) => h - 30 + sin((x / w) * 5 + index * 2) * 5, s = 34;
  g.translate(80, 0);
  const road = (a: number, b: number, fill: CanvasGradient | string) => {
    g.fillStyle = fill;
    g.beginPath();
    for (let x = a; x <= b; x += 6) g.lineTo(x, up(x) - 3.5 - noise(x * 0.08, index * 9) * 2.5);
    for (let x = b; x >= a; x -= 6) g.lineTo(x, up(x) + 4 + noise(x * 0.07, index * 9 + 4) * 3.5);
    g.fill();
  };
  road(0, w, "rgba(112,140,150,.26)");
  if (x1 > 0) {
    const way = g.createLinearGradient(0, 0, x1, 0);
    way.addColorStop(0, "rgba(200,128,86,.5)");
    if (then !== null && then < now) way.addColorStop(then / now, "rgba(226,148,92,.72)");
    way.addColorStop(1, "#ffcf86");
    road(0, x1, way);
  }
  g.save();
  g.translate(x1, up(x1));
  g.scale(1, 0.2);
  const pool = g.createRadialGradient(0, 0, 0, 0, 0, 80);
  pool.addColorStop(0, "rgba(255,196,107,.5)");
  pool.addColorStop(0.4, "rgba(255,186,92,.2)");
  pool.addColorStop(1, "rgba(255,186,92,0)");
  g.fillStyle = pool;
  g.fillRect(-80, -80, 160, 160);
  g.restore();
  if (then !== null) lamp(g, { sx: (w * then) / 100, sy: up((w * then) / 100) - 2, s: s * 0.74, side: -1 }, "dark");
  lamp(g, { sx: x1, sy: up(x1) - 2, s, side: -1 }, "lit");
}

/** One small lamp: for the key (90 by 90 px) and for a skill without enough practice (30 by 72 px). */
export function paintLamp(cv: HTMLCanvasElement, state: "lit" | "dark", place: "key" | "row"): void {
  const c = open(cv);
  if (!c) return;
  lamp(c.g, place === "key" ? { sx: 50, sy: 69, s: 16, side: -1 } : { sx: 20, sy: c.h - 6, s: 29, side: -1 }, state);
}
