/**
 * The land: one height field seen by two cameras, painted once into canvases and lit by the moon.
 * walk = the home screen, looking up the path. long = the same path from the side.
 */
import { BUDDY, YOU, lamp, walker, type LampState } from "./figures";
import { GRID, PI, abs, ceil, clamp, clock, cos, ease, exp, fbm, floor, hypot, isCalm, isWide, log, max, min, mix, noise, pow, random, round, sin, sqrt, Stopped, type Clock } from "./maths";
import { closed, lampsOf, type LandStep, type SceneModel, type View } from "./model";

type RGB = [number, number, number];
const YOU_LIGHT: RGB = [255, 168, 112], BUDDY_LIGHT: RGB = [112, 224, 166], WARM: RGB = [255, 186, 92], PALE: RGB = [205, 232, 224];

/* ---------- cameras ---------- */
export type Disc = { x: number; y: number; r: number; me: number; him: number };
type Place = { sx: number; sy: number; d: number };
type Camera = {
  f: number; cx: number; hor: number; cam: number; near: number; end: number; peak: number; stop: number; most: number; least: number;
  clear: number; fog: number; low: number; sky: number; moon: Disc; trees: number; seed: number; steps: Place[]; knots: Place[]; across: boolean;
  keep: (x: number, y: number, p: number) => boolean; shade: (x: number, y: number) => number; fade: (y: number) => number;
};
/** With no path the land still needs one: an unnamed step without lamps. */
const shaped = (m: SceneModel): LandStep[] => (m.steps.length > 0 ? m.steps : [{ number: 0, name: "", done: 0, total: 0 }]);

function discOf(m: SceneModel, box: HTMLElement): Disc {
  const r = box.offsetWidth / 2.72, full = closed(m) ? 1.18 : 1;
  return {
    x: box.offsetLeft + r * 1.36, y: box.offsetTop + r * 1.36, r,
    me: full * (0.6 + 0.5 * (m.me.lit / m.me.goal)),
    him: m.buddy === null ? 0 : full * (0.62 + 0.48 * (m.buddy.lit / m.buddy.goal)),
  };
}

function walkCamera(W: number, H: number, m: SceneModel, moon: Disc): Camera {
  const here = m.here, count = shaped(m).length, small = !isWide(), tab = small && W >= 900;
  const c = tab ? W * 0.69 : small ? W * 0.5 : W * 0.665, amp = small ? min(W * 0.25, 150) : min(W * 0.125, 200), dH = 25, dN = 150;
  const lo = small ? H * (tab ? 0.88 : W > 700 ? 0.73 : 0.79) : H * 0.9, hor = moon.y + moon.r + (small ? 14 : 30), hi = hor + (small ? 14 : 24), mid = small ? mix(hi, H, 0.31) : mix(hi, H, 0.42);
  const steps = Array.from({ length: count }, (_, i): Place => {
    const side = (i - here) % 2 ? 1 : -1, back = (here - i) / max(here, 1), on = (i - here) / max(count - 1 - here, 1);
    return i <= here
      ? { sx: c + side * amp * (1 + 0.1 * back), sy: mix(mid, lo, pow(back, 0.9)), d: dH * pow(0.56, back) }
      : { sx: c + side * amp * (1 - 0.55 * on), sy: hi + (mid - hi) * pow(1 - on, 1.35), d: dH * pow(dN / dH, pow(on, 0.9)) };
  });
  return {
    f: small ? 820 : 1080, cx: c, hor, cam: 9, near: 5, end: 165, peak: small ? 26 : 32, stop: dN, most: small ? 28 : 50, least: small ? 10.5 : 13,
    clear: 26, fog: 200, low: 1, sky: hor, moon, trees: small ? 1500 : 2400, seed: 11, steps, across: false,
    knots: [{ sx: c - (here % 2 ? 1 : -1) * amp * 1.2, sy: H * 1.14, d: 8 }, ...steps, { sx: moon.x, sy: hi - 9, d: 205 }],
    keep: small && !tab ? (x, _y, p) => p > 110 && x > W * 0.12 && x < W * 0.9 : (x, y, p) => (x < W * 0.43 && y > H * 0.42 && p > 90) || (abs(x - moon.x) < moon.r * 1.3 && y < hor + 40 && y - p < hor - 34),
    shade: small && !tab ? (_x, y) => ease(H * 0.74, H * 0.88, y) * 0.84 : (x, y) => (1 - ease(W * 0.24, W * 0.54, x)) * ease(H * 0.16, H * 0.4, y) * 0.84,
    fade: (y) => ease(small && !tab ? H * 0.86 : H * 0.84, H, y),
  };
}

function longCamera(W: number, H: number, m: SceneModel): Camera {
  const count = shaped(m).length, small = !isWide(), pad = small ? 92 : max(110, W * 0.112);
  const steps = Array.from({ length: count }, (_, i): Place => {
    const t = count > 1 ? i / (count - 1) : 0.5;
    return { sx: pad + (W - 2 * pad) * t, sy: H * (0.69 - 0.17 * t + sin(i * 2.1 + 0.6) * 0.026), d: 30 + sin(i * 1.7) * 3 };
  });
  return {
    f: small ? 760 : 940, cx: W / 2, hor: H * 0.4, cam: 9, near: 7, end: 120, peak: 17, stop: 1e9, most: 99, least: 1, clear: 34, fog: 120, low: 2, sky: H * 0.36,
    moon: { x: W * 0.52, y: 0, r: 0, me: 0.5, him: m.buddy === null ? 0 : 0.5 }, trees: small ? 1500 : 2400, seed: 23, steps, across: true,
    knots: [{ sx: -60, sy: H * 0.72, d: 27 }, ...steps, { sx: W + 60, sy: H * 0.47, d: 36 }], keep: () => false, shade: (_x, y) => ease(H * 0.6, H * 0.76, y) * 0.62,
    fade: (y) => max(1 - ease(0, H * 0.4, y), ease(H * 0.8, H, y)),
  };
}

/* ---------- trees: a few drawn once, then planted in the land with real depth ---------- */
type Tree = { w: number; h: number; px: Uint8ClampedArray };
const forest: Tree[] = [];
/** Three sizes each of six trees: number `kind * 3 + size`. */
async function trees(rest: Clock["rest"]): Promise<Tree[]> {
  while (forest.length < 18) {
    const wait = rest();
    if (wait) await wait;
    if (forest.length < 18) forest.push(tree((forest.length / 3) | 0, [176, 60, 26][forest.length % 3]));
  }
  return forest;
}
function tree(k: number, h: number): Tree {
    const w = floor(h * 0.62), c = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return { w: 0, h: 0, px: new Uint8ClampedArray() };
    const q = random(40 + k), m = 54.5;
    g.scale(h / 176, h / 176);
    g.fillStyle = "rgb(70,0,0)";
    g.fillRect(m - 2, 120, 4, 56);
    if (k < 4) {
      for (let y = 4; y < 164; y += 3.4) {
        const s = pow(y / 168, 0.84) * (36 + k * 3) * (0.72 + 0.4 * abs(sin(y * 0.19 + k)));
        for (const d of [-1, 1]) {
          const l = s * (0.65 + q() * 0.5);
          g.fillStyle = `rgb(${(90 + q() * 110) | 0},0,0)`;
          g.beginPath();
          g.moveTo(m, y - 5);
          g.lineTo(m + d * l, y + 5 + q() * 6);
          g.lineTo(m + d * l * 0.55, y + 6);
          g.lineTo(m, y + 7);
          g.fill();
        }
      }
    } else {
      for (let n = 0; n < 420; n++) {
        const a = q() * PI * 2, e = sqrt(q()), x = m + cos(a) * e * 44, y = 72 + sin(a) * e * 62 + noise(x * 0.07 + k * 9, 3) * 16 - 8;
        g.fillStyle = `rgb(${clamp(150 - (y - 50) * 0.8 + q() * 60, 70, 210) | 0},0,0)`;
        g.beginPath();
        g.ellipse(x, y, 4 + q() * 5, 2.5 + q() * 3, q() * 3, 0, 7);
        g.fill();
      }
    }
    return { w, h, px: g.getImageData(0, 0, w, h).data };
}

/* ---------- layers ---------- */
const NAMES = ["sky", "base", "carry", "kindle", "picked", "grain", "things"] as const;
type Layers = Record<(typeof NAMES)[number], HTMLCanvasElement>;
function layer(name: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.dataset.layer = name;
  c.setAttribute("aria-hidden", "true");
  c.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none";
  return c;
}
function context(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const g = c.getContext("2d");
  if (!g) throw new Stopped();
  return g;
}

/** First and cheap: the sky, small and stretched, with the light the two halves of the moon throw on it. */
async function paintSky(cv: HTMLCanvasElement, o: Camera, W: number, H: number, rest: Clock["rest"]): Promise<void> {
  const ss = 0.2, sw = ceil(W * ss), sh = ceil((o.across ? H * 0.6 : min(H, o.hor + 160)) * ss), M = o.moon, g = context(Object.assign(document.createElement("canvas"), { width: sw, height: sh })), im = g.createImageData(sw, sh), D = im.data;
  for (let Y = 0, p = 0; Y < sh; Y++) {
    const wait = rest();
    if (wait) await wait;
    for (let X = 0; X < sw; X++, p += 4) {
      const sx = X / ss, sy = Y / ss, v = clamp(sy / o.sky), a = ease(0, 0.8, v), c = ease(0.5, 1.1, v), e = o.fade(sy);
      let r = mix(mix(9, 17, a), 42, c), G = mix(mix(18, 40, a), 76, c), b = mix(mix(36, 64, a), 92, c);
      const cl = ease(0.45, 0.75, fbm(sx * 0.0036 + 8, sy * 0.022 + sx * 0.002, 4)) * ease(0.05, 0.5, v);
      if (M.r) {
        const d1 = hypot(sx - M.x + M.r * 0.35, sy - M.y) / M.r, d2 = hypot(sx - M.x - M.r * 0.35, sy - M.y) / M.r;
        const h1 = M.me * (0.62 * exp(-d1 * d1 * 1.1) + 0.22 * exp(-d1 * 0.9) + cl * 0.3 * exp(-d1 * 0.5)), h2 = M.him * (0.52 * exp(-d2 * d2 * 1.1) + 0.2 * exp(-d2 * 0.9) + cl * 0.28 * exp(-d2 * 0.5));
        r += 190 * h1 + 50 * h2;
        G += 96 * h1 + 150 * h2;
        b += 50 * h1 + 100 * h2;
      } else {
        r += cl * 9;
        G += cl * 12;
        b += cl * 12;
      }
      const n = (noise(X * 3.1, Y * 3.7) - 0.5) * 2;
      D[p] = mix(r, 10, e) + n;
      D[p + 1] = mix(G, 20, e) + n;
      D[p + 2] = mix(b, 27, e) + n;
      // runs out below the horizon, so there is no edge to see while the land is still on its way
      D[p + 3] = 255 * (o.across ? 1 : 1 - ease(o.hor, o.hor + 160, sy));
    }
  }
  cv.width = sw;
  cv.height = sh;
  cv.style.width = `${sw / ss}px`;
  cv.style.height = `${sh / ss}px`;
  context(cv).putImageData(im, 0, 0);
}

/** A little film grain, so the soft colours do not show bands. */
function paintGrain(cv: HTMLCanvasElement): void {
  if (cv.style.background) return;
  const g = context(Object.assign(cv, { width: 128, height: 128 })), dots = g.createImageData(128, 128), speck = random(3);
  for (let i = 0; i < dots.data.length; i += 4) {
    dots.data[i] = dots.data[i + 1] = dots.data[i + 2] = speck() > 0.5 ? 255 : 0;
    dots.data[i + 3] = 1 + speck() * 7;
  }
  g.putImageData(dots, 0, 0);
  cv.style.background = `url(${cv.toDataURL()})`;
  cv.width = cv.height = 1;
}

/* ---------- the land itself ---------- */
type Lit = { sx: number; sy: number; x: number; y: number; z: number; s: number; side?: number; r?: number };
type Land = {
  put: (x: number, z: number) => Lit; half: (z: number) => number; center: (key: number) => [number, number];
  light: (cv: HTMLCanvasElement, lamps: Lit[], rgb: RGB, power: number) => Promise<void>; stars: (g: CanvasRenderingContext2D) => void;
};

async function paintLand(base: HTMLCanvasElement, o: Camera, W: number, H: number, rest: Clock["rest"]): Promise<Land> {
  const small = !isWide(), q = small ? 1 : 0.6, w = floor(W * q), h = floor(H * q), { f, cx, hor, cam, across } = o, M = o.moon;
  // the path as knots: for the walk they are keyed by depth, for the long view by distance across
  const K = o.knots.map((k) => ({ x: ((k.sx - cx) * k.d) / f, z: k.d, y: cam - ((k.sy - hor) * k.d) / f })).sort((a, b) => (across ? a.x - b.x : a.z - b.z));
  const keyOf = (k: { x: number; z: number }) => (across ? k.x : log(k.z)), LUT = 1600, lc = new Float32Array(LUT + 1), ly = new Float32Array(LUT + 1), k0 = keyOf(K[0]), k1 = keyOf(K[K.length - 1]);
  for (let i = 0, s = 0; i <= LUT; i++) {
    const key = k0 + ((k1 - k0) * i) / LUT;
    while (s < K.length - 2 && key > keyOf(K[s + 1])) s++;
    const t = clamp((key - keyOf(K[s])) / (keyOf(K[s + 1]) - keyOf(K[s]))), e = t * t * (3 - 2 * t);
    lc[i] = across ? mix(K[s].z, K[s + 1].z, e) : mix(K[s].x, K[s + 1].x, e);
    ly[i] = mix(K[s].y, K[s + 1].y, across ? e : t);
  }
  const at = (x: number, z: number) => (clamp(((across ? x : log(z)) - k0) / (k1 - k0)) * LUT) | 0, half = (z: number) => 0.75 + 0.013 * z;
  const height = (x: number, z: number) => {
    const i = at(x, z), side = across ? z - lc[i] : x - lc[i], c = abs(side), hw = half(z), off = ease(hw * 1.2, hw * 3 + 9, c);
    let y = ly[i];
    if (off) {
      if (!across) y += off * ((fbm(x * 0.03 + 31, z * 0.03, 3) - 0.36) * min(z * 0.2, 30) + (side < 0 ? min(c * 0.05, 5) * ease(10, 40, z) : 0));
      else if (side < 0) y += side * 0.1 - off * 1.2 * fbm(x * 0.12, z * 0.12, 2);
      else y += off * (fbm(x * 0.035 + 5, z * 0.035, 3) - 0.34) * min(26, c * 0.34);
    }
    const far = z > o.end ? ease(o.end, o.end * 1.9, z) : 0;
    if (far) {
      const v = across ? 1 : 1 - 0.8 * exp(-pow((cx + (x * f) / z - M.x) / (M.r * 1.55), 4));
      y += far * (o.peak * v * (0.35 + pow(fbm(x * 0.011 + 3, z * 0.006, 4), 1.5) * 2) - y * 0.5);
    }
    return y;
  };
  // for every pixel: depth, how well it takes light, slope, which side it faces
  const Z = new Float32Array(w * h).fill(1e9), T = new Float32Array(w * h), S = new Float32Array(w * h), E = new Float32Array(w * h);
  const fq = f * q, hq = hor * q, cq = cx * q, ZS: number[] = [];
  for (let z = o.near; z < o.end * 4.2; z *= z < 40 ? 1.016 : 1.024) ZS.push(z);
  const nz = ZS.length, back = 8, old = new Float32Array(nz * back);
  for (let X = 0; X < w; X++) {
    const wait = rest();
    if (wait) await wait;
    let top = h, pz = o.near, ph = height(((X - cq) * pz) / fq, pz);
    for (let k = 0; k < nz; k++) {
      const z = ZS[k], x = ((X - cq) * z) / fq, y = height(x, z), dx = (back * z) / fq, j = k * back + (X % back), was = X < back ? height(x - dx, z) : old[j];
      old[j] = y;
      const sy = hq + ((cam - y) * fq) / z;
      if (sy < top) {
        const sl = (y - was) / dx, lit = clamp(0.5 - ((y - ph) / (z - pz + 0.001)) * 0.5 + sl * 0.55), face = clamp(0.5 - sl * 1.1), a = max(0, sy | 0), n = top - a;
        for (let Y = a, m = 0; Y < top; Y++, m++) {
          const p = Y * w + X;
          Z[p] = mix(z, pz, m / n);
          S[p] = lit;
          E[p] = face;
        }
        top = a;
      }
      pz = z;
      ph = y;
    }
  }
  // plant trees, never in front of the path
  const line: [number, number, number][] = [];
  for (let i = 0; i <= LUT; i += 14) {
    const key = k0 + ((k1 - k0) * i) / LUT, z = across ? lc[i] : exp(key), x = across ? key : lc[i];
    line.push([cx + (x * f) / z, hor + ((cam - ly[i]) * f) / z, z]);
  }
  const isTree = new Uint8Array(w * h), q2 = random(o.seed), TREES = await trees(rest);
  for (let n = 0; n < o.trees; n++) {
    const wait = rest();
    if (wait) await wait;
    const z = o.near * 1.5 * pow((o.end * 2.6) / o.near / 1.5, pow(q2(), 0.8)), sx = (q2() * 1.1 - 0.05) * W, x = ((sx - cx) * z) / f, i = at(x, z), c = abs(across ? z - lc[i] : x - lc[i]);
    const kind = (q2() * (z > o.end * 0.7 ? 4 : 6)) | 0, pick = q2(), tall = (kind < 4 ? 6.5 : 5) * (0.6 + q2() * 0.7) * min(1, 0.55 + z / 90);
    if (c < half(z) * 2 + 2.5 || fbm(x * 0.05 + 60, z * 0.05, 2) < 0.5 - z * 0.0006 + pick * 0.08) continue;
    const y = height(x, z), sy = hor + ((cam - y) * f) / z, px = (tall * f) / z, wide = px * 0.31;
    if (o.keep(sx, sy, px)) continue;
    if (line.some(([a, b, d]) => abs(a - sx) < wide + 16 && d > z - 1 && b > sy - px - 6 && b < sy + 40 + px * 0.1)) continue;
    const H2 = px * q, t = TREES[kind * 3 + (H2 > 70 ? 0 : H2 > 26 ? 1 : 2)], sc = t.h / H2, W2 = t.w / sc, X0 = sx * q - W2 / 2, Y0 = sy * q - H2 * 0.97;
    for (let Y = max(0, Y0 | 0); Y < min(h, Y0 + H2); Y++) for (let X = max(0, X0 | 0); X < min(w, X0 + W2); X++) {
      const u = ((X - X0) * sc) | 0, v = ((Y - Y0) * sc) | 0;
      if (u < 0 || v < 0 || u >= t.w || v >= t.h) continue;
      const s = (v * t.w + u) * 4, p = Y * w + X;
      if (t.px[s + 3] > 110 && z < Z[p]) {
        Z[p] = z;
        S[p] = t.px[s] / 255;
        E[p] = u / t.w;
        isTree[p] = 1;
      }
    }
  }
  // colour: ground by light, path and mist. Apricot from your side of the moon, green from your buddy's. Open to the sky where there is no land
  const sideOf = (sx: number) => ease(M.x - W * 0.24, M.x + W * 0.24, sx), SX = new Float32Array(w), RE = new Float32Array(w), SH = new Float32Array(w), full = o.shade(0, H) || 1;
  for (let X = 0; X < w; X++) {
    SX[X] = sideOf(X / q);
    RE[X] = exp(-pow((X / q - M.x) / (W * (small ? 0.7 : 0.4)), 2));
    SH[X] = o.shade(X / q, H);
  }
  const g = context(Object.assign(document.createElement("canvas"), { width: w, height: h })), im = g.createImageData(w, h), D = im.data;
  for (let Y = 0; Y < h; Y++) {
    const wait = rest();
    if (wait) await wait;
    const sy = Y / q, e = o.fade(sy), down = mix(1, 0.42, clamp((sy - hor) / (H - hor))), dark = o.shade(0, sy) / full;
    for (let X = 0; X < w; X++) {
      const p = Y * w + X, z = Z[p], sx = X / q;
      let r: number, G: number, b: number, alpha = 255;
      if (z > 1e8) {
        // thin mist that passes in front of the moon's foot
        if (!M.r || sy < M.y || abs(sx - M.x) > M.r * 2.4) continue;
        const k = ease(M.y + M.r * 0.25, M.y + M.r * 1.25, sy) * (1 - ease(M.r * 1.2, M.r * 2.4, abs(sx - M.x)));
        if (k < 0.01) continue;
        const s = sideOf(sx), a = ease(0.3, 0.74, fbm(sx * 0.008 + 3, sy * 0.035, 3)) * k * 0.62;
        r = mix(104, 66, s);
        G = mix(92, 118, s);
        b = 104;
        alpha = a * 255;
      } else {
        const x = ((X - cq) * z) / fq, wy = cam - ((Y - hq) * z) / fq, s = SX[X], re = RE[X] * down, a1 = M.me * re * (1 - s * 0.8), g1 = M.him * re * (0.2 + s * 0.8), e1 = (1 - E[p]) * a1, e2 = E[p] * g1;
        if (isTree[p]) {
          const t = S[p];
          T[p] = 0.22 + t * 0.6;
          r = 7 + t * 15 + (92 * e1 + 12 * e2) * t;
          G = 18 + t * 26 + (44 * e1 + 66 * e2) * t;
          b = 25 + t * 28 + (22 * e1 + 40 * e2) * t;
        } else {
          const det = noise(x * 1.3, z) * 0.7 + noise(x * 3.1, z * 2.3) * 0.3, tuft = noise(x * 5.5, z * 2.2), t0 = clamp(S[p] * 0.8 + (det - 0.5) * 0.55 + (tuft - 0.5) * 0.22), t = mix(t0, floor(t0 * 5 + 0.5) / 5, 0.62);
          r = 11 + t * 25 + (150 * e1 + 14 * e2) * t;
          G = 25 + t * 38 + (72 * e1 + 112 * e2) * t;
          b = 33 + t * 38 + (34 * e1 + 66 * e2) * t;
          const i = at(x, z), u = across ? z - lc[i] : x - lc[i], c = abs(u), hw = half(z), pathy = (1 - ease(hw * 0.74, hw * 1.08, c + (det - 0.5) * hw * 0.7)) * (1 - ease(o.stop, o.stop * 1.2, z));
          if (pathy > 0) {
            const rim = ease(0.3, 0.95, c / hw), k = pathy * 0.84;
            r = mix(r, 70 + tuft * 26, k);
            G = mix(G, 84 + tuft * 24, k);
            b = mix(b, 88 + tuft * 18, k);
            const l1 = M.me * pathy * re * (u < 0 ? 0.35 + rim : 0.3) * (1 - s * 0.55), l2 = M.him * pathy * re * (u > 0 ? 0.35 + rim : 0.3) * (0.35 + s * 0.65);
            r += 118 * l1 + 4 * l2;
            G += 54 * l1 + 82 * l2;
            b += 18 * l1 + 44 * l2;
          }
          T[p] = mix(0.34 + tuft * 0.2 + GRID[((X * 7) ^ (Y * 131)) & 65535] * 0.2, 0.95 + tuft * 0.2, pathy);
        }
        const mist = 1 - exp(-max(0, z - o.clear) / o.fog), low = z < o.clear * 1.2 ? 0 : clamp(1 - (wy - o.low) / 7) * ease(o.clear * 1.2, o.end, z) * (0.35 + noise(x * 0.02, z * 0.03) * 0.6), m = clamp(mist + low * (1 - mist) * 0.6);
        r = mix(r, 44 + 92 * a1 + 16 * g1, m);
        G = mix(G, 78 + 30 * a1 + 62 * g1, m);
        b = mix(b, 94 + 4 * a1 + 30 * g1, m);
      }
      const d = SH[X] * dark, i = p * 4;
      D[i] = mix(mix(r, 6, d), 10, e);
      D[i + 1] = mix(mix(G, 15, d), 20, e);
      D[i + 2] = mix(mix(b, 22, d), 27, e);
      D[i + 3] = alpha;
    }
  }
  base.width = w;
  base.height = h;
  context(base).putImageData(im, 0, 0);

  return {
    half,
    center: (key) => {
      const i = (clamp((key - k0) / (k1 - k0)) * LUT) | 0;
      return across ? [key, lc[i]] : [lc[i], exp(key)];
    },
    put: (x, z) => {
      const y = height(x, z);
      return { x, y, z, sx: cx + (x * f) / z, sy: hor + ((cam - y) * f) / z, s: clamp(f / z, o.least, o.most) };
    },
    // lamplight that really falls on this ground and on these trees
    light: async (cv, lamps, rgb, power) => {
      const sc = small ? 0.5 : 0.55, lw = floor(w * sc), lh = floor(h * sc), A = new Float32Array(lw * lh);
      for (const l of lamps) {
        const big = (l.s * l.z) / f, r0 = 2.3 * big * (l.r ?? 1), reach = ((r0 * 4.4 * f) / l.z) * q * sc, lx = l.sx * q * sc, ly2 = l.sy * q * sc, ht = l.y + 1.3 * big;
        for (let Y = max(0, (ly2 - reach) | 0); Y < min(lh, ly2 + reach); Y++) {
          const wait = rest();
          if (wait) await wait;
          for (let X = max(0, (lx - reach) | 0); X < min(lw, lx + reach); X++) {
            const X1 = (X / sc) | 0, Y1 = (Y / sc) | 0, p = Y1 * w + X1, z = Z[p];
            if (z > 1e8) continue;
            const a = ((X1 - cq) * z) / fq - l.x, c = z - l.z, e = cam - ((Y1 - hq) * z) / fq - ht, d = (a * a + c * c + e * e) / (r0 * r0);
            if (d < 19) A[Y * lw + X] += ((T[p] * power) / pow(1 + d, 1.55)) * (1 - d / 19);
          }
        }
      }
      cv.width = lw;
      cv.height = lh;
      const gl = context(cv), out = gl.createImageData(lw, lh);
      for (let p = 0; p < A.length; p++) if (A[p]) {
        const a = 1 - exp(-A[p]), e = 1 - o.fade(((p / lw) | 0) / q / sc);
        out.data[p * 4] = rgb[0];
        out.data[p * 4 + 1] = mix(rgb[1], rgb[1] * 0.78, 1 - a);
        out.data[p * 4 + 2] = mix(rgb[2], rgb[2] * 0.6, 1 - a);
        out.data[p * 4 + 3] = a * 235 * e;
      }
      gl.putImageData(out, 0, 0);
    },
    stars: (g2) => {
      const s = random(5);
      for (let n = 0; n < W * 0.07; n++) {
        const x = s() * W, y = pow(s(), 1.3) * (across ? H * 0.36 : hor * 0.8), e = 0.18 + s() * 0.5, k = 0.5 + s() * 0.65, p = floor(y * q) * w + floor(x * q);
        if (Z[p] > 1e8 && hypot(x - M.x, y - M.y) > M.r * 1.25) {
          g2.fillStyle = `rgba(246,237,221,${e * (1 - o.fade(y))})`;
          g2.beginPath();
          g2.arc(x, y, k, 0, 7);
          g2.fill();
        }
      }
    },
  };
}

/* ---------- put the course on the land ---------- */
type Hooks = {
  root: HTMLElement;
  /** Walk only: the box the moon is drawn in. It sits inside `root`, placed by CSS. */
  moon?: HTMLElement;
  /** Long only: one element per step of the model, in order. They are moved under their lamps. */
  places?: HTMLElement[];
  /** The picture is there: after the first paint and after every new width. */
  onReady?: () => void;
  /** Walk only: a step number on the land was clicked. */
  onPick?: (i: number) => void;
};
export type LandHandle = {
  /** Shine pale light on one step. Null, or the step where you stand: nothing extra. */
  pick: (i: number | null) => void;
  /** Light the next lamp while the main button is hovered or focused. */
  kindle: (on: boolean) => void;
  destroy: () => void;
};

/**
 * Paints inside `root`, over several frames, and again when its width changes. Sets `root.dataset.ready`
 * when the picture is there. Adds its own canvases and labels and takes them all away in `destroy`.
 */
export function startLand(m: SceneModel, view: View, { root, moon, places, onReady, onPick }: Hooks): LandHandle {
  const across = view === "long", steps = shaped(m), cv = Object.fromEntries(NAMES.map((n) => [n, layer(n)])) as Layers;
  root.prepend(cv.sky);
  (moon ?? cv.sky).after(cv.base, cv.carry, cv.kindle, cv.picked, cv.grain, cv.things);
  for (const c of [cv.kindle, cv.picked]) Object.assign(c.style, { opacity: "0", transition: `opacity ${isCalm() ? 140 : 620}ms` });
  for (const c of [cv.base, cv.things]) c.style.opacity = "0";
  let now = clock(), labels: HTMLElement[] = [], picked: number | null = null, burning = false, wait = 0, pickWait = 0, width = 0, draw = () => {}, shine: ((i: number) => void) | null = null;

  const label = (part: string, text: string, css: string, who = "") => {
    const b = document.createElement(part === "stone" ? "button" : "span");
    if (b instanceof HTMLButtonElement) b.type = "button";
    b.dataset.part = part;
    if (who) b.dataset.who = who;
    b.tabIndex = -1;
    b.setAttribute("aria-hidden", "true");
    b.textContent = text;
    b.style.cssText = `position:absolute;white-space:nowrap;${css}`;
    b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: isCalm() ? 140 : 620 });
    labels.push(b);
    root.append(b);
    return b;
  };

  async function build() {
    now.stop();
    const mine = (now = clock()), rest = mine.rest, W = root.clientWidth, H = root.clientHeight, wide = isWide(), here = m.here, N = steps.length;
    width = W;
    if (W === 0 || H === 0) return;
    const o = across ? longCamera(W, H, m) : walkCamera(W, H, m, discOf(m, moon ?? root));
    await paintSky(cv.sky, o, W, H, rest);
    paintGrain(cv.grain);
    await new Promise((done) => setTimeout(done));
    const L = await paintLand(cv.base, o, W, H, rest), lampsIn = steps.map((s) => lampsOf(s));
    const key = (i: number) => (across ? ((o.steps[i].sx - o.cx) * o.steps[i].d) / o.f : log(o.steps[i].d)), sp = !wide && W < 1000 ? 32 : min(42, W / N / 5);
    const rows = steps.map((_, i) => Array.from({ length: lampsIn[i].count }, (_lamp, j) => {
      const count = lampsIn[i].count, lit = j < lampsIn[i].lit;
      if (across) {
        const sx = o.steps[i].sx + (j - (count - 1) / 2) * sp;
        let x = key(i), z = o.steps[i].d;
        for (let n = 4; n--;) {
          z = L.center(x)[1] + L.half(z) + 0.5;
          x = ((sx - o.cx) * z) / o.f;
        }
        return { ...L.put(x, z), side: 1, lit, step: i };
      }
      const side = j % 2 ? 1 : -1, row = floor(j / 2), [x, z] = L.center(key(i) + (row - (ceil(count / 2) - 1) / 2) * 0.17 + (j % 2) * 0.03), e = max(1, (o.least * z) / o.f);
      return { ...L.put(x + side * (L.half(z) + 0.55) * (wide ? 1 : 0.74) * mix(1, e, 0.7), z), side: -side, lit, step: i };
    }));
    // people stand just before the lamps of the step they are on. On the same step they walk side by side
    const stand = (i: number, finished: boolean, beside: boolean) => {
      if (across) return L.put(...L.center(key(i) + (finished ? 1.9 : -1.55) - (beside ? 1.5 : 0)));
      const [x, z] = L.center(finished ? key(i) + 0.22 : i > 0 ? mix(key(i), key(i - 1), wide ? 0.47 : 0.6) : key(0) + (here > 0 && !wide ? 0.05 : -0.14));
      return L.put(x + (beside ? max(1.5, (o.least * z) / o.f) : 0), z);
    };
    const me = stand(here, m.finished, false), w = m.walker, him = w ? stand(w.at, w.finished, w.at === here && w.finished === m.finished) : null;
    if (across) for (const p of [me, him]) if (p) p.s *= 0.94;
    const carried = (p: Lit): Lit => ({ ...p, sx: p.sx + 0.6 * p.s, x: p.x + 0.6, r: 1.1 }), all = rows.flat(), next = all.find((l) => !l.lit), tmp = document.createElement("canvas");
    await L.light(tmp, all.filter((l) => l.lit), WARM, 1.25);
    context(cv.base).drawImage(tmp, 0, 0, cv.base.width, cv.base.height);

    draw = () => {
      const r = min(devicePixelRatio || 1, 2), g = context(cv.things);
      cv.things.width = W * r;
      cv.things.height = H * r;
      g.scale(r, r);
      L.stars(g);
      const state = (l: (typeof all)[number]): LampState => (l.lit || (burning && l === next) ? "lit" : l.step === picked && picked !== here ? "pale" : "dark");
      const order: [number, () => void][] = all.map((l) => [l.z, () => lamp(g, l, state(l))]);
      order.push([me.z, () => walker(g, me, YOU)]);
      if (him) order.push([him.z, () => walker(g, him, BUDDY)]);
      order.sort((a, b) => b[0] - a[0]).forEach(([, paint]) => paint());
    };
    draw();

    labels.forEach((n) => n.remove());
    labels = [];
    const tag = (p: Lit, text: string, who: string) => label("tag", text, `left:${round(p.sx)}px;top:${round(p.sy - p.s * 2.25 - 30)}px;transform:translateX(-50%);pointer-events:none`, who);
    const close = him && abs(him.sx - me.sx) < 64 && abs(him.sy - me.sy) < 40;
    tag(close ? { ...me, sx: me.sx - 12 } : me, "You", "me");
    if (w && him) tag(close ? { ...him, sx: him.sx + (him.sx < me.sx ? -14 : 14) } : him, w.name, "him");
    const names = labels.map((n) => n.getBoundingClientRect());
    m.steps.forEach((s, i) => {
      const ls = rows[i].length ? rows[i] : [{ ...L.put(...L.center(key(i))), lit: false, step: i }], low = max(...ls.map((l) => l.sy));
      if (across) {
        const el = places?.[i];
        if (!el) return;
        const wPlace = min(190, (W - 40) / N - 6), t = min(...ls.map((l) => l.sy - l.s * 2.3)), mid = ls.reduce((a, l) => a + l.sx, 0) / ls.length;
        Object.assign(el.style, { left: `${round(clamp(mid - wPlace / 2, 4, W - wPlace - 4))}px`, top: `${round(t)}px`, width: `${round(wPlace)}px`, paddingTop: `${round(low - t + 30)}px` });
        return;
      }
      const by = [...ls].sort((a, b) => a.sx - b.sx), last = by[by.length - 1], l = by[0].sx - by[0].s * 0.1, r = last.sx + last.s * 0.1, left = (i - here) % 2 === 0 && l > 34;
      const b = label("stone", String(s.number), `${left ? `right:${round(W - l + 4)}px` : `left:${round(min(r + 6, W - 40))}px`};top:${round((left ? by[0] : last).sy - 29)}px`);
      b.dataset.step = String(i);
      const a = b.getBoundingClientRect(), hit = names.find((n) => a.left < n.right && n.left < a.right && a.top < n.bottom && n.top < a.bottom);
      if (hit) b.style.translate = `${round(a.left + a.right < hit.left + hit.right ? hit.left - a.right - 2 : hit.right - a.left + 2)}px 0`;
      if (picked === i) b.dataset.on = "";
      b.onclick = () => onPick?.(i);
    });
    for (const c of [cv.base, cv.things]) Object.assign(c.style, { opacity: "1", transition: `opacity ${isCalm() ? 140 : 620}ms` });
    root.dataset.ready = "";
    onReady?.();

    shine = (i) => void L.light(cv.picked, rows[i], PALE, i === here ? 0.8 : 1.5).then(() => (cv.picked.style.opacity = "1")).catch(quiet);
    await L.light(cv.carry, [carried(me)], YOU_LIGHT, 1.5);
    if (him) {
      await L.light(tmp, [carried(him)], BUDDY_LIGHT, 1.35);
      const g = context(cv.carry);
      g.globalCompositeOperation = "lighter";
      g.drawImage(tmp, 0, 0);
    }
    if (next) await L.light(cv.kindle, [next], WARM, 1.5);
  }

  const quiet = (e: unknown) => {
    if (!(e instanceof Stopped)) throw e;
  };
  const resized = new ResizeObserver(() => {
    if (root.clientWidth === width) return;
    clearTimeout(wait);
    wait = window.setTimeout(() => void build().catch(quiet), width === 0 ? 0 : 160);
  });
  // painted only when it comes near the screen
  const near = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    near.disconnect();
    resized.observe(root);
  }, { rootMargin: "500px" });
  near.observe(root);
  return {
    pick: (i) => {
      picked = i;
      labels.forEach((n) => n.toggleAttribute("data-on", i !== null && n.dataset.step === String(i)));
      draw();
      cv.picked.style.opacity = "0";
      clearTimeout(pickWait);
      if (i !== null && m.steps[i]) pickWait = window.setTimeout(() => shine?.(i), 90);
    },
    kindle: (on) => {
      burning = on;
      cv.kindle.style.opacity = on ? "1" : "0";
      draw();
    },
    destroy: () => {
      now.stop();
      near.disconnect();
      resized.disconnect();
      clearTimeout(wait);
      clearTimeout(pickWait);
      [...Object.values(cv), ...labels].forEach((n) => n.remove());
      delete root.dataset.ready;
    },
  };
}
