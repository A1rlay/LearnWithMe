/**
 * The moon: one glass band for each activity of the week's goal. Yours on the left, your buddy's on the right.
 * WebGL2 when there is any, the same bands painted on a 2D canvas when there is not.
 */
import { PI, abs, clamp, cos, ease, exp, hypot, max, min, mix, pow, round, sign, sin } from "./maths";
import { closed, type SceneModel } from "./model";

const VS = `#version 300 es
in vec3 aP;in vec3 aN;in vec2 aQ;uniform mat4 uM;uniform vec3 uCam;out vec3 P,N;out vec2 Q;
void main(){vec4 w=uM*vec4(aP,1.);P=w.xyz;N=mat3(uM)*aN;Q=aQ;float e=uCam.x-P.z;gl_Position=vec4(P.xy*uCam.y,(e-uCam.x)*.3*e,e);}`;
const FS = `#version 300 es
precision highp float;in vec3 P,N;in vec2 Q;uniform vec3 uDeep,uMain,uHi,uOther,uCam,uL,uL2;uniform float uLit,uSel,uGlow,uT;out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 n=normalize(N),v=normalize(vec3(0,0,uCam.x)-P);float nv=max(dot(n,v),0.),f=pow(1.-nv,2.2);
vec3 kl=normalize(vec3(-.5,.9,.75));float key=max(dot(n,kl),0.);
vec3 a=uL-P;float d=length(a),core=max(dot(n,a/d),0.)/(.25+d*d*.9);
vec3 b=uL2-P;float d2=length(b),cross=max(dot(n,b/d2),0.)/(.3+d2*d2);
float sp=pow(max(dot(n,normalize(kl+v)),0.),22.),edge=smoothstep(.62,1.,Q.x),wave=.5+.5*sin(P.y*2.2+P.x*1.6+uT*.5),low=smoothstep(-1.2,1.1,P.y+P.z*.6);
vec3 c=uDeep*(.30+.55*key*low)+uMain*(.14+.42*key*key*low+.20*edge+.14*wave*key)+uMain*core*1.1+uHi*(core*core*.75+sp*.10+f*.12)+uMain*f*.55+uOther*cross*.34;
c*=1.+uSel*.28;c=1.-exp(-c*1.6);
float l=dot(c,vec3(.3,.6,.1)),s=floor(l*7.+.5+(h(floor(gl_FragCoord.xy*.5))-.5)*.5)/7.;c*=mix(1.,s/max(l,.05),.16);
c=mix(c,vec3(.17,.31,.38),smoothstep(-.1,-1.5,P.y)*.18);
float rim=smoothstep(.80,.97,Q.x);vec3 g=mix(uMain,uHi,.38);float ga=.030+.15*f+rim*.16*(1.+uGlow*2.1),fill=clamp(uLit,0.,1.);
o=vec4(mix(g*ga,c,fill),mix(ga*.95,1.,fill));}`;
const UNIFORMS = ["uM", "uCam", "uDeep", "uMain", "uHi", "uOther", "uL", "uL2", "uLit", "uSel", "uGlow", "uT"] as const;

type V3 = [number, number, number];
type M3 = [V3, V3, V3];
type Tone = { deep: V3; main: V3; hi: V3 };
const ME: Tone = { deep: [0.6, 0.17, 0.08], main: [1, 0.5, 0.23], hi: [1, 0.86, 0.67] }, HIM: Tone = { deep: [0.03, 0.25, 0.18], main: [0.15, 0.66, 0.43], hi: [0.8, 1, 0.88] };
const ARC = 1.75, DIST = 5, FOV = 3.2, DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const turn = (R: M3, v: V3): V3 => [dot(R[0], v), dot(R[1], v), dot(R[2], v)];
const times = (p: M3, q: M3): M3 => {
  const row = (r: V3): V3 => [r[0] * q[0][0] + r[1] * q[1][0] + r[2] * q[2][0], r[0] * q[0][1] + r[1] * q[1][1] + r[2] * q[2][1], r[0] * q[0][2] + r[1] * q[1][2] + r[2] * q[2][2]];
  return [row(p[0]), row(p[1]), row(p[2])];
};
const rot = (x: number, y: number, z: number): M3 =>
  times([[cos(z), -sin(z), 0], [sin(z), cos(z), 0], [0, 0, 1]], times([[1, 0, 0], [0, cos(x), -sin(x)], [0, sin(x), cos(x)]], [[cos(y), 0, sin(y)], [0, 1, 0], [-sin(y), 0, cos(y)]]));
const unit = (v: V3): V3 => {
  const l = hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

type Mesh = { pos: Float32Array; nor: Float32Array; q: Float32Array; idx: Uint16Array };
const LONG = 52, ROUND = 28;
/** A closed strip: rings of its cross-section, swept along an arc. */
function strip(s: number, R: number, wid: number, T: number, tilt: number): Mesh {
  const A = rot(tilt, 0, 0), ne = 5, n = ROUND + 1, size = (LONG + 1) * n, pos = new Float32Array(size * 3), q = new Float32Array(size * 2), idx = new Uint16Array(LONG * ROUND * 6);
  for (let i = 0, p = 0; i <= LONG; i++) {
    const a = sin((i / LONG - 0.5) * PI), long = pow(abs(a), ne), w = pow(max(0, 1 - long), 1 / ne), th = a * ARC, thick = T * pow(w, 0.7), ct = cos(th), st = sin(th);
    for (let j = 0; j <= ROUND; j++, p++) {
      const u = (j / ROUND) * 6.28319, sn = sin(u), b = w * cos(u), ps = -b * wid, r = R + thick * sign(sn) * pow(abs(sn), 0.75);
      pos.set(turn(A, [-ct * cos(ps) * r * s, st * cos(ps) * r, sin(ps) * r * s]), p * 3);
      q[p * 2] = pow(long + pow(abs(b), ne), 1 / ne);
    }
  }
  for (let i = 0, p = 0; i < LONG; i++) for (let j = 0; j < ROUND; j++, p += 6) {
    const a = i * n + j;
    idx.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], p);
  }
  const N = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], mx = uy * vz - uz * vy, my = uz * vx - ux * vz, mz = ux * vy - uy * vx;
    for (const x of [a, b, c]) {
      N[x] += mx;
      N[x + 1] += my;
      N[x + 2] += mz;
    }
  }
  for (let i = 0; i <= LONG; i++) for (let k = 0; k < 3; k++) {
    const a = i * n * 3 + k, b = (i * n + ROUND) * 3 + k;
    N[a] = N[b] = N[a] + N[b];
  }
  for (const i of [0, LONG]) for (let k = 0; k < 3; k++) {
    let s2 = 0;
    for (let j = 0; j <= ROUND; j++) s2 += N[(i * n + j) * 3 + k];
    for (let j = 0; j <= ROUND; j++) N[(i * n + j) * 3 + k] = s2;
  }
  return { pos, nor: N, q, idx };
}

type Band = { c: Tone; s: 1 | -1; k: number; R: number; tilt: number; day: number | null; open: boolean; has: boolean; mesh: Mesh; lit: number; sel: number; out: number; glow: number };
function bandsOf(m: SceneModel): Band[] {
  const one = (c: Tone, s: 1 | -1, side: SceneModel["me"]): Band[] => Array.from({ length: side.goal }, (_, k) => {
    const many = side.goal > 3, R = 1.15 - k * (many ? 0.74 / (side.goal - 1) : 0.29), tilt = s * (0.5 + k * (many ? 0.62 / (side.goal - 1) : 0.22)), has = k < side.lit;
    const open = s > 0 && k === side.lit && !side.days.includes(m.today);
    return { c, s, k, R, tilt, has, open, day: has ? (side.days[k] ?? null) : open ? m.today : null, mesh: strip(s, R, many ? 0.17 : 0.34, many ? 0.034 : 0.05, tilt), lit: 0, sel: 0, out: 0, glow: open ? 1 : -0.45 };
  });
  return [...one(ME, 1, m.me), ...(m.buddy ? one(HIM, -1, m.buddy) : [])];
}

type Scene = { bands: Band[]; alone: boolean; whole: boolean; yaw: number; apart: number };
const pose = (sc: Scene) => rot(0.15, 0.35 + sc.yaw, 0.2);
const shift = (sc: Scene, p: Band) => -p.s * (sc.apart + p.out * 0.03);
const lights = (sc: Scene, p: Band): [V3, V3] => (p.s > 0 ? [[-0.15, 0, 0.1], [0.3, 0, 0]] : [[sc.whole ? 0.1 : 0.15, 0, sc.whole ? -0.75 : 0.1], [-0.3, 0, 0]]);

function glass(cv: HTMLCanvasElement, sc: Scene): ((t: number) => void) | null {
  const gl = cv.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true }), pr = gl?.createProgram();
  if (!gl || !pr) return null;
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const x = gl.createShader(t);
    if (!x) return null;
    gl.shaderSource(x, s);
    gl.compileShader(x);
    gl.attachShader(pr, x);
  }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const U = Object.fromEntries(UNIFORMS.map((k) => [k, gl.getUniformLocation(pr, k)])) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  const vaos = new Map(sc.bands.map((p) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    for (const [n, a, s] of [["aP", p.mesh.pos, 3], ["aN", p.mesh.nor, 3], ["aQ", p.mesh.q, 2]] as const) {
      const l = gl.getAttribLocation(pr, n);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, s, gl.FLOAT, false, 0, 0);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, p.mesh.idx, gl.STATIC_DRAW);
    return [p, vao] as const;
  }));
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform3f(U.uCam, DIST, FOV, 0);
  return (t) => {
    const w = round(cv.clientWidth * min(max(devicePixelRatio || 1, 1.5), 2));
    if (!w || gl.isContextLost()) return;
    if (cv.width !== w) cv.width = cv.height = w;
    gl.viewport(0, 0, w, w);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(U.uT, t);
    const R = pose(sc);
    const one = (p: Band) => {
      const o = turn(R, [shift(sc, p), 0, 0]), [l, l2] = lights(sc, p);
      gl.bindVertexArray(vaos.get(p) ?? null);
      gl.uniformMatrix4fv(U.uM, false, [R[0][0], R[1][0], R[2][0], 0, R[0][1], R[1][1], R[2][1], 0, R[0][2], R[1][2], R[2][2], 0, ...o, 1]);
      gl.uniform3fv(U.uDeep, p.c.deep);
      gl.uniform3fv(U.uMain, p.c.main);
      gl.uniform3fv(U.uHi, p.c.hi);
      gl.uniform3fv(U.uOther, sc.alone ? [0, 0, 0] : p.s > 0 ? HIM.main : ME.main);
      gl.uniform3fv(U.uL, turn(R, l));
      gl.uniform3fv(U.uL2, turn(R, l2));
      gl.uniform1f(U.uLit, p.lit);
      gl.uniform1f(U.uSel, p.sel);
      gl.uniform1f(U.uGlow, p.glow);
      gl.drawElements(gl.TRIANGLES, p.mesh.idx.length, gl.UNSIGNED_SHORT, 0);
    };
    // your bands first: they stand in front
    gl.enable(gl.BLEND);
    gl.depthMask(true);
    sc.bands.filter((p) => p.has && p.lit > 0.02).forEach(one);
    gl.depthMask(false);
    sc.bands.filter((p) => !p.has || p.lit <= 0.02).sort((a, b) => a.R - b.R).forEach((p) => {
      gl.cullFace(gl.FRONT);
      one(p);
      gl.cullFace(gl.BACK);
      one(p);
    });
    gl.depthMask(true);
  };
}

/** The same bands without WebGL: facets painted from back to front. */
function drawn(cv: HTMLCanvasElement, sc: Scene): (() => void) | null {
  const g = cv.getContext("2d");
  if (!g) return null;
  const kl = unit([-0.5, 0.9, 0.75]);
  return () => {
    const r = min(devicePixelRatio || 1, 2), w = round(cv.clientWidth * r), R = pose(sc), n = ROUND + 1, faces: { z: number; color: string; pts: [number, number][]; solid: boolean }[] = [];
    cv.width = cv.height = w;
    g.lineJoin = "round";
    for (const p of sc.bands) {
      const { pos, nor, q } = p.mesh, o = turn(R, [shift(sc, p), 0, 0]), li = lights(sc, p).map((v) => turn(R, v)), V: V3[] = [], F: V3[] = [], other = p.s > 0 ? HIM : ME, solid = p.lit > 0.5;
      for (let i = 0; i < pos.length; i += 3) {
        const v = turn(R, [pos[i], pos[i + 1], pos[i + 2]]);
        V.push([v[0] + o[0], v[1] + o[1], v[2] + o[2]]);
        F.push(unit(turn(R, [nor[i], nor[i + 1], nor[i + 2]])));
      }
      const at = (k: number): [number, number] => {
        const v = V[k], e = ((w / 2) * FOV) / (DIST - v[2]);
        return [w / 2 + v[0] * e, w / 2 - v[1] * e];
      };
      for (let i = 0; i < LONG; i++) for (let j = 0; j < ROUND; j++) {
        const a = i * n + j, P = V[a], N = F[a], nv = dot(N, unit([-P[0], -P[1], DIST - P[2]]));
        if (nv < -0.12 && p.lit > 0.9) continue;
        const to = (l: V3, k: number, m: number) => {
          const d: V3 = [l[0] - P[0], l[1] - P[1], l[2] - P[2]], D = hypot(...d);
          return max(0, dot(N, d) / D) / (k + D * D * m);
        };
        const f = pow(1 - min(1, abs(nv)), 2.2), key = max(0, dot(N, kl)), core = to(li[0], 0.25, 0.9), cross = sc.alone ? 0 : to(li[1], 0.3, 1), e = ease(0.62, 1, q[a * 2]), low = ease(-1.2, 1.1, P[1] + P[2] * 0.6), rim = ease(0.8, 0.97, q[a * 2]);
        let color: string;
        if (solid) {
          const part = (h: 0 | 1 | 2) => 255 * mix(1 - exp(-1.6 * (1 + p.sel * 0.28) * (p.c.deep[h] * (0.3 + 0.55 * key * low) + p.c.main[h] * (0.17 + 0.42 * key * key * low + 0.2 * e + core * 1.1 + f * 0.42) + p.c.hi[h] * (core * core * 0.55 + f * 0.12) + other.main[h] * cross * 0.34)), [0.17, 0.31, 0.38][h], (1 - ease(-1.5, -0.1, P[1])) * 0.18);
          color = `rgb(${part(0) | 0},${part(1) | 0},${part(2) | 0})`;
        } else {
          const part = (h: 0 | 1 | 2) => (255 * mix(p.c.main[h], p.c.hi[h], 0.38)) | 0;
          color = `rgba(${part(0)},${part(1)},${part(2)},${mix(0.03 + 0.15 * f + rim * 0.16 * (1 + p.glow * 2.1), 1, p.lit).toFixed(3)})`;
        }
        faces.push({ z: P[2], color, pts: [at(a), at(a + 1), at(a + n + 1), at(a + n)], solid });
      }
    }
    for (const { color, pts, solid } of faces.sort((a, b) => a.z - b.z)) {
      g.fillStyle = g.strokeStyle = color;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fill();
      if (solid) {
        g.lineWidth = 1.2;
        g.stroke();
      }
    }
  };
}

export type MoonHandle = {
  /** Bring forward the bands of one day (Monday is 0). Null: all alike. */
  pick: (day: number | null) => void;
  /** Half light the next band while the main button is hovered or focused. */
  preview: (on: boolean) => void;
  destroy: () => void;
};

/**
 * Draws in `moon` and hangs the day names in `marks` (an empty box of the same size, on top of the land).
 * Nothing moves by itself for longer than 4.5 seconds (WCAG 2.2.2). Still when motion is reduced,
 * when the tab is hidden, when the moon is off screen and on a device that cannot keep up.
 */
export function startMoon(m: SceneModel, { moon, marks, onPick }: { moon: HTMLElement; marks: HTMLElement; onPick?: (day: number) => void }): MoonHandle {
  const sc: Scene = { bands: bandsOf(m), alone: m.buddy === null, whole: closed(m), yaw: 0, apart: 0.2 };
  const canvas = () => {
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    moon.replaceChildren(c);
    return c;
  };
  const gl = glass(canvas(), sc), paint = gl ?? drawn(canvas(), sc), svgNs = "http://www.w3.org/2000/svg", svg = document.createElementNS(svgNs, "svg");
  svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;overflow:visible";
  marks.replaceChildren(svg);
  const ties = sc.bands.filter((p) => p.day !== null).map((p) => {
    const b = document.createElement("button"), l = svg.appendChild(document.createElementNS(svgNs, "line")), c = svg.appendChild(document.createElementNS(svgNs, "circle"));
    b.type = "button";
    b.tabIndex = -1;
    b.setAttribute("aria-hidden", "true");
    b.textContent = p.open ? "Today" : DAYS[p.day ?? 0];
    b.dataset.part = "mark";
    b.dataset.who = p.s > 0 ? "me" : "him";
    b.style.cssText = `position:absolute;white-space:nowrap;translate:${p.s > 0 ? "-100%" : "0"} -50%`;
    b.onclick = () => p.day !== null && onPick?.(p.day);
    c.setAttribute("r", "2.4");
    marks.append(b);
    return { p, b, l, c };
  });
  const tie = () => {
    const w = marks.clientWidth, R = pose(sc), u = w / 2.72;
    for (const { p, b, l, c } of ties) {
      const n = ties.filter((t) => t.p.s === p.s).length, gap = n > 4 ? 28 : max(30, u * 0.34), y0 = w / 2 + (p.k - (n - 1) / 2) * gap - u * (p.s > 0 ? 0.05 : n > 1 ? 0 : 0.3), x0 = w / 2 - p.s * u * (p.s > 0 ? 1.27 : 1.2);
      const th = p.s < 0 ? 0.3 : n > 4 ? 0.7 - p.k * 0.22 : ([0.42, 0.26, -0.1][p.k] ?? 0), q = turn(rot(p.tilt, 0, 0), [-cos(th) * p.R * p.s, sin(th) * p.R, 0]);
      q[0] += shift(sc, p);
      const v = turn(R, q), e = ((w / 2) * FOV) / (DIST - v[2]), x = w / 2 + v[0] * e, y = w / 2 - v[1] * e;
      b.style.left = `${x0}px`;
      b.style.top = `${y0}px`;
      const end: [string, number][] = [["x1", x0 + p.s * 3], ["y1", y0], ["x2", x], ["y2", y]];
      end.forEach(([k, val]) => l.setAttribute(k, val.toFixed(1)));
      c.setAttribute("cx", x.toFixed(1));
      c.setAttribute("cy", y.toFixed(1));
    }
  };

  /* movement: the bands light up one after another while the moon turns into place, then it rests */
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let day: number | null = null, preview = false, run = 0, t0: number | null = null, last = 0, seen = true, slow = 0, until = 4500;
  const settle = (k: number, t: number) => {
    const any = sc.bands.some((p) => p.has && p.day === day && day !== null), to = (a: number, b: number) => (abs(b - a) < 0.004 ? b : mix(a, b, k));
    sc.apart = to(sc.apart, sc.whole && t > 1.3 ? 0.03 : 0.2);
    for (const p of sc.bands) {
      const on = p.has && day !== null && p.day === day;
      p.lit = to(p.lit, p.has ? Number(t > p.k * 0.25 + (p.s > 0 ? 0.15 : 0.3)) : p.open && preview ? 0.86 : 0);
      p.sel = to(p.sel, on ? 0.9 : any && p.has ? -1.5 : sc.whole ? 0.12 : 0);
      p.out = to(p.out, on && !sc.whole ? 1 : 0);
      p.glow = to(p.glow, p.open ? (day === m.today || preview ? 2 : 1) : -0.45);
    }
  };
  const still = () => {
    sc.yaw = 0;
    settle(1, 99);
    paint?.(0);
    tie();
  };
  const frame = (ms: number) => {
    run = 0;
    t0 ??= ms;
    const t = (ms - t0) / 1000, gone = last ? ms - last : 16;
    last = ms;
    slow = gone > 70 && gone < 900 ? slow + 1 : 0;
    if (slow > 7) return still();
    sc.yaw = -0.2 * (1 - clamp(t / 4.2)) ** 3;
    settle(1 - exp(-min(0.2, gone / 1000) * 6), t);
    paint?.(min(t, 4.5));
    tie();
    if (ms - t0 < until) wake();
    else last = 0;
  };
  function wake() {
    if (calm.matches || !gl || slow > 7) return still();
    if (!run && !document.hidden && seen) run = requestAnimationFrame(frame);
  }
  /** Something was asked for: move for 1.2 seconds more. */
  const again = () => {
    if (t0 !== null) until = max(until, performance.now() - t0 + 1200);
    wake();
  };
  const watch = new IntersectionObserver((es) => {
    seen = es[0].isIntersecting;
    if (seen) wake();
  });
  const sized = new ResizeObserver(again);
  watch.observe(moon);
  sized.observe(moon);
  document.addEventListener("visibilitychange", wake);
  calm.addEventListener("change", wake);
  return {
    pick: (d) => {
      day = d;
      ties.forEach(({ p, b }) => b.toggleAttribute("data-on", p.has && d !== null && p.day === d));
      again();
    },
    preview: (on) => {
      preview = on;
      again();
    },
    destroy: () => {
      cancelAnimationFrame(run);
      watch.disconnect();
      sized.disconnect();
      document.removeEventListener("visibilitychange", wake);
      calm.removeEventListener("change", wake);
      moon.replaceChildren();
      marks.replaceChildren();
    },
  };
}
