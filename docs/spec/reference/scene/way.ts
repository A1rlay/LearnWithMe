/** The way above a quiz: one lamp for each question, and you walking past them. */
import { YOU, lamp, walker } from "./figures";
import { clamp, fbm, isCalm, max, min, mix, noise, pow, random, sin } from "./maths";

export type WayHandle = {
  /** Walk to question `i` (from 0). */
  move: (i: number) => void;
  /** Light the lamps of these questions. */
  light: (answered: readonly number[]) => void;
  destroy: () => void;
};

/**
 * Draws inside `root`, which CSS gives a width and a height. `spill` is how far below `root`, in pixels,
 * the ground goes on and the lantern light falls: 190 on the night page, 0 where the page is light.
 */
export function startWay(root: HTMLElement, { total, at, answered, spill }: { total: number; at: number; answered: readonly number[]; spill: number }): WayHandle {
  const [far, near] = [0, 1].map(() => {
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = `position:absolute;left:0;top:0;width:100%;height:calc(100% + ${spill}px);pointer-events:none`;
    return c;
  });
  root.prepend(far, near);
  let W = 0, H = 0, S = 0, small = false, gap = 0, x0 = 0, most = 6, here = at, slide = 0, lit = new Set(answered), run = 0;
  const firstShown = (i: number) => clamp(i - 2, 0, max(0, total - most));
  const X = (i: number) => x0 + (i - slide) * gap, stand = (i: number) => X(i) - (small ? 21 : 36), ground = (x: number) => S - (small ? 24 : 34) + sin((x / W) * 5 + 0.6) * (small ? 3 : 7);
  const open = (c: HTMLCanvasElement) => {
    const r = min(devicePixelRatio || 1, 2), g = c.getContext("2d");
    c.width = W * r;
    c.height = H * r;
    g?.scale(r, r);
    return g;
  };
  function paintFar() {
    const g = open(far), rnd = random(7);
    if (!g) return;
    const sky = g.createLinearGradient(0, 0, 0, S);
    sky.addColorStop(0, "#0a1424");
    sky.addColorStop(1, "#1d3a48");
    g.fillStyle = sky;
    g.fillRect(0, 0, W, S);
    for (const [x, c] of [[0.4, "255,168,112"], [0.64, "112,224,166"]] as const) {
      const l = g.createRadialGradient(W * x, S * 0.8, 0, W * x, S * 0.8, max(W * 0.3, 170));
      l.addColorStop(0, `rgba(${c},.26)`);
      l.addColorStop(0.5, `rgba(${c},.08)`);
      l.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = l;
      g.fillRect(0, 0, W, S);
    }
    for (let n = 0; n < W * 0.05; n++) {
      g.fillStyle = `rgba(246,237,221,${0.15 + rnd() * 0.4})`;
      g.beginPath();
      g.arc(rnd() * W, rnd() * S * 0.6, 0.5 + rnd() * 0.5, 0, 7);
      g.fill();
    }
    const ridge = (y: number, tall: number, c: string, seed: number) => {
      const top = (x: number) => y - fbm(x * 0.006 + seed, seed, 3) * S * 0.3 + S * 0.1;
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, top(x));
      g.lineTo(W, H);
      g.fill();
      for (let x = rnd() * 8; x < W; x += 5 + rnd() * 13) {
        if (noise(x * 0.02, seed * 7) < 0.4) continue;
        const h = tall * (0.5 + rnd() * 0.7), t = top(x) + 2;
        g.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = t - h * (1 - k * 0.24), b = h * (0.07 + k * 0.045);
          g.moveTo(x, a);
          g.lineTo(x + b, a + h * 0.34);
          g.lineTo(x - b, a + h * 0.34);
        }
        g.fill();
      }
    };
    ridge(S * 0.78, S * 0.1, "#1b3640", 3);
    ridge(S * 0.9, S * 0.16, "#12252e", 11);
    const land = g.createLinearGradient(0, S - 50, 0, H);
    land.addColorStop(0, "#16272d");
    land.addColorStop(0.45, "#0f1c23");
    land.addColorStop(1, "#0a141b");
    g.fillStyle = land;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) g.lineTo(x, ground(x) - 7);
    g.lineTo(W, H);
    g.fill();
    g.fillStyle = "rgba(120,138,140,.34)";
    g.beginPath();
    for (let x = 0; x <= W + 8; x += 6) g.lineTo(x, ground(x) - 3 - noise(x * 0.08, 1) * 2);
    for (let x = W + 8; x >= 0; x -= 6) g.lineTo(x, ground(x) + 5 + noise(x * 0.07, 4) * 3);
    g.fill();
  }
  function paintNear() {
    const g = open(near), s = small ? 21 : 32, me = stand(here);
    if (!g) return;
    const shine = (x: number, c: string, a: number, r: number) => {
      g.save();
      g.translate(x, ground(x));
      g.scale(1, 0.3);
      const l = g.createRadialGradient(0, 0, 0, 0, 0, r);
      l.addColorStop(0, `rgba(${c},${a})`);
      l.addColorStop(0.4, `rgba(${c},${a * 0.36})`);
      l.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = l;
      g.fillRect(-r, -r * 0.1, r * 2, r * 1.1);
      g.restore();
    };
    const shown = Array.from({ length: total }, (_, i) => i).filter((i) => X(i) > -40 && X(i) < W + 40);
    shown.filter((i) => lit.has(i)).forEach((i) => shine(X(i), "255,186,92", 0.42, s * 4));
    shine(me, "255,178,112", 0.4, small ? 210 : 430);
    shown.forEach((i) => lamp(g, { sx: X(i), sy: ground(X(i)) - 1, s, side: 1 }, lit.has(i) ? "lit" : "dark"));
    walker(g, { sx: me, sy: ground(me) + 3, s: s * 0.86 }, YOU);
  }
  function size() {
    if (root.clientWidth === W && root.offsetHeight === S) return;
    W = root.clientWidth;
    S = root.offsetHeight;
    H = S + spill;
    small = W < 700;
    most = small ? 7 : 10;
    const count = min(total, most);
    gap = count > 1 ? (small ? (W - 68) / (max(count, 4) - 1) : min(150, (W - 160) / (count - 1))) : 0;
    x0 = small ? (count < 4 ? W / 2 - ((count - 1) / 2) * gap : 34) : W / 2 - ((count - 1) / 2) * gap;
    slide = firstShown(here);
    paintFar();
    paintNear();
  }
  const sized = new ResizeObserver(size);
  sized.observe(root);
  size();
  return {
    move: (i) => {
      cancelAnimationFrame(run);
      const a = here, b = i, s0 = slide, s1 = firstShown(i);
      const go = (k: number) => {
        here = mix(a, b, k);
        slide = mix(s0, s1, k);
        paintNear();
      };
      if (isCalm()) return go(1);
      const t0 = performance.now(), step = (t: number) => {
        const k = clamp((t - t0) / 620);
        go(1 - pow(1 - k, 3));
        if (k < 1) run = requestAnimationFrame(step);
      };
      run = requestAnimationFrame(step);
    },
    light: (now) => {
      lit = new Set(now);
      paintNear();
    },
    destroy: () => {
      cancelAnimationFrame(run);
      sized.disconnect();
      far.remove();
      near.remove();
    },
  };
}
