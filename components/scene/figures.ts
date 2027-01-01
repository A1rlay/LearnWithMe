/** The things that stand on the land: a street lamp and a person with a lantern, seen from behind. */
import { PI, max } from "./maths";

export type Spot = { sx: number; sy: number; s: number; side?: number };
export type LampState = "lit" | "dark" | "pale";

/** `s` is the lamp's scale in pixels: the post is 2 s tall. "pale" is the step being looked at. */
export function lamp(g: CanvasRenderingContext2D, l: Spot, state: LampState): void {
  const s = l.s, lw = max(1.2, 0.07 * s), d = l.side || 1;
  g.save();
  g.translate(l.sx, l.sy);
  g.lineCap = "round";
  const gx = d * 0.42 * s, gy = -1.72 * s, a = 0.17 * s, hgt = 0.46 * s;
  const glass = () => {
    g.beginPath();
    g.moveTo(gx - a * 0.8, gy);
    g.lineTo(gx + a * 0.8, gy);
    g.lineTo(gx + a, gy + hgt);
    g.lineTo(gx - a, gy + hgt);
    g.closePath();
  };
  const halo = (r: number, stops: [number, string][]) => {
    const c = g.createRadialGradient(gx, gy + hgt / 2, 0, gx, gy + hgt / 2, r);
    stops.forEach(([at, color]) => c.addColorStop(at, color));
    g.fillStyle = c;
    g.beginPath();
    g.arc(gx, gy + hgt / 2, r, 0, 7);
    g.fill();
  };
  if (state === "lit") halo(1.9 * s, [[0, "rgba(255,205,120,.62)"], [0.22, "rgba(255,186,92,.26)"], [0.55, "rgba(255,170,80,.07)"], [1, "rgba(255,170,80,0)"]]);
  g.strokeStyle = state === "lit" ? "#2a2015" : "#0a1414";
  g.lineWidth = lw;
  g.beginPath();
  g.moveTo(0, 0.06 * s);
  g.lineTo(0, -1.78 * s);
  g.quadraticCurveTo(0, -2.08 * s, d * 0.22 * s, -2.06 * s);
  g.quadraticCurveTo(gx, -2.04 * s, gx, gy - 0.1 * s);
  g.stroke();
  if (state !== "lit") {
    g.strokeStyle = "rgba(190,214,208,.5)";
    g.lineWidth = max(0.7, lw * 0.28);
    g.beginPath();
    g.moveTo(-lw * 0.34, 0);
    g.lineTo(-lw * 0.34, -1.74 * s);
    g.stroke();
  }
  if (state === "pale") halo(1.5 * s, [[0, "rgba(214,240,231,.6)"], [0.3, "rgba(200,232,222,.18)"], [1, "rgba(200,232,222,0)"]]);
  glass();
  if (state === "lit") {
    const c = g.createLinearGradient(0, gy, 0, gy + hgt);
    c.addColorStop(0, "#ffc873");
    c.addColorStop(0.6, "#fff3d2");
    c.addColorStop(1, "#ffb854");
    g.fillStyle = c;
  } else g.fillStyle = state === "pale" ? "#e8f6ef" : "rgba(120,152,154,.42)";
  g.fill();
  g.strokeStyle = state === "lit" ? "#5a3a14" : "#cfe0d8";
  g.lineWidth = max(0.9, 0.035 * s);
  g.stroke();
  g.fillStyle = state === "lit" ? "#3a270f" : "#0f1d1d";
  g.beginPath();
  g.moveTo(gx - a * 1.2, gy + 0.02 * s);
  g.lineTo(gx, gy - 0.15 * s);
  g.lineTo(gx + a * 1.2, gy + 0.02 * s);
  g.fill();
  g.fillRect(gx - a * 1.1, gy + hgt, a * 2.2, 0.05 * s);
  g.restore();
}

export type Look = {
  hem: number; coat: string; dark: string; edge: string; pack: [string, string];
  hair: string; hairLit: string; bun: boolean; glow: [string, string]; flame: string;
};
/** You wear apricot, your buddy wears green. Nothing here describes the real person. */
export const YOU: Look = { hem: 0.36, coat: "#c76440", dark: "#4a231b", edge: "#f09a68", pack: ["#2a2a2c", "#7a5f40"], hair: "#160f0e", hairLit: "#5a3320", bun: true, glow: ["255,206,150", "255,178,112"], flame: "#fff0d6" };
export const BUDDY: Look = { hem: 0.43, coat: "#4d9a77", dark: "#16362f", edge: "#8fdcb4", pack: ["#1f2b2c", "#48685a"], hair: "#191412", hairLit: "#4a4030", bun: false, glow: ["176,255,214", "104,224,164"], flame: "#eafff2" };

/** Drawn in units of body height. `s` is the same scale as a lamp standing at that spot. */
export function walker(g: CanvasRenderingContext2D, p: Spot, who: Look): void {
  const u = p.s * 2.25;
  g.save();
  g.translate(p.sx, p.sy);
  g.scale(u, u);
  g.lineCap = g.lineJoin = "round";
  const shape = (c: CanvasGradient | string, [x0, y0, ...rest]: number[]) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x0, y0);
    for (let i = 0; i < rest.length; i += 6) g.bezierCurveTo(rest[i], rest[i + 1], rest[i + 2], rest[i + 3], rest[i + 4], rest[i + 5]);
    g.closePath();
    g.fill();
  };
  const lit = (a: string, b: string) => {
    const c = g.createLinearGradient(-0.17, 0, 0.17, 0);
    c.addColorStop(0, a);
    c.addColorStop(0.55, a);
    c.addColorStop(1, b);
    return c;
  };
  const curve = (color: CanvasGradient | string, width: number, lines: number[][]) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    for (const [a, b, c, d, e, f] of lines) {
      g.moveTo(a, b);
      g.quadraticCurveTo(c, d, e, f);
    }
    g.stroke();
  };
  g.fillStyle = "rgba(4,10,10,.5)";
  g.beginPath();
  g.ellipse(-0.1, 0.005, 0.26, 0.035, 0, 0, 7);
  g.fill();
  // legs mid step, boots
  curve(lit("#121b1f", "#4a3a2b"), 0.088, [[-0.052, -0.44, -0.066, -0.24, -0.07, -0.05], [0.058, -0.44, 0.075, -0.26, 0.062, -0.09]]);
  g.fillStyle = "#0b1012";
  g.beginPath();
  g.roundRect(-0.125, -0.055, 0.1, 0.055, 0.02);
  g.roundRect(0.02, -0.1, 0.092, 0.055, 0.02);
  g.fill();
  // far arm, coat, pack
  curve(who.dark, 0.072, [[-0.125, -0.765, -0.19, -0.62, -0.155, -0.47]]);
  const hem = -who.hem;
  shape(lit(who.dark, who.coat), [-0.065, -0.845, -0.16, -0.82, -0.16, -0.74, -0.15, -0.62, -0.145, -0.53, -0.17, hem - 0.06, -0.178, hem, -0.06, hem + 0.028, 0.06, hem + 0.028, 0.178, hem, 0.17, hem - 0.06, 0.145, -0.53, 0.15, -0.62, 0.16, -0.74, 0.16, -0.82, 0.065, -0.845]);
  shape(lit(who.pack[0], who.pack[1]), [-0.095, -0.79, -0.05, -0.825, 0.05, -0.825, 0.095, -0.79, 0.118, -0.7, 0.118, -0.6, 0.1, -0.53, 0.05, -0.505, -0.05, -0.505, -0.1, -0.53, -0.118, -0.6, -0.118, -0.7, -0.095, -0.79]);
  curve("rgba(8,12,12,.55)", 0.012, [[-0.1, -0.69, 0, -0.665, 0.1, -0.69]]);
  // arm with the lantern
  curve(lit(who.dark, who.edge), 0.074, [[0.128, -0.765, 0.215, -0.665, 0.262, -0.585]]);
  g.fillStyle = "#d99a63";
  g.beginPath();
  g.arc(0.272, -0.572, 0.029, 0, 7);
  g.fill();
  // neck, head, hair
  g.fillStyle = "#9a6844";
  g.fillRect(-0.03, -0.88, 0.06, 0.06);
  shape(lit(who.hair, who.hairLit), [-0.072, -0.93, -0.082, -1.02, 0.082, -1.02, 0.074, -0.93, 0.07, -0.885, 0.04, -0.868, 0, -0.868, -0.04, -0.868, -0.066, -0.885, -0.072, -0.93]);
  g.beginPath();
  if (who.bun) {
    g.fillStyle = lit(who.hair, who.hairLit);
    g.arc(-0.004, -1.014, 0.043, 0, 7);
  } else {
    g.fillStyle = lit(who.pack[0], who.edge);
    g.roundRect(-0.085, -0.882, 0.17, 0.052, 0.026);
  }
  g.fill();
  // the lantern itself
  const x = 0.275, y = -0.5, c = g.createRadialGradient(x, y + 0.04, 0, x, y + 0.04, 0.8);
  c.addColorStop(0, `rgba(${who.glow[0]},.75)`);
  c.addColorStop(0.16, `rgba(${who.glow[1]},.32)`);
  c.addColorStop(0.5, `rgba(${who.glow[1]},.07)`);
  c.addColorStop(1, `rgba(${who.glow[1]},0)`);
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y + 0.04, 0.8, 0, 7);
  g.fill();
  g.strokeStyle = "#2a1c0d";
  g.lineWidth = 0.012;
  g.beginPath();
  g.arc(x, y - 0.03, 0.04, PI, 0);
  g.stroke();
  g.fillStyle = who.flame;
  g.beginPath();
  g.roundRect(x - 0.04, y - 0.02, 0.08, 0.115, 0.016);
  g.fill();
  g.fillStyle = "#3a270f";
  g.fillRect(x - 0.05, y - 0.035, 0.1, 0.024);
  g.fillRect(x - 0.048, y + 0.09, 0.096, 0.018);
  g.restore();
}
