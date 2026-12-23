"use client";

import { useEffect, useRef } from "react";

/* ────────────────────────────────────────────────────────────────────────
   Full-bleed ASCII koi pond.

   Each fish is a chain of spine points dragged behind a steered head, with a
   travelling sine wave added sideways. A character cell looks up where it
   sits on the fish (how far along the body, how far from the spine) and picks
   a glyph by density and a colour by koi pattern.

   Text stays readable because of a mask measured from the elements marked
   `data-koi-avoid` in the canvas host's parent: characters thin out and dim
   as they approach them, so there is no panel behind the copy.

   Speed: a cell is one number (glyph, tone, brightness). Only cells whose
   number changed since the last frame are repainted, as opaque copies from a
   pre-drawn atlas. All buffers are allocated once per resize.
   ──────────────────────────────────────────────────────────────────────── */

const TAU = Math.PI * 2;
const FRAME_MS = 1000 / 30;
const MAX_PIXELS = 5_300_000; // canvas backing store cap, lowers DPR if needed

/* ── Characters and colours ─────────────────────────────────────────────── */

/** Glyphs from empty to solid; the water glyph follows the density ramp. */
const GLYPHS = " .:-=+*#%@~";
const RAMP_MAX = 9;
const G_DOT = 1;
const G_DASH = 3;
const G_TILDE = 10;

const T_WATER = 0;
const T_RIPPLE = 1;
const T_FIN = 2;
const T_BODY = 3;
const T_EDGE = 4;
const T_PATCH = 5;
const T_SUMI = 6;

/**
 * Each theme has its own look. Dark is light catching the fish: plain
 * characters on black. Light is ink on paper: heavier strokes, a wash of
 * colour behind the body, and patches outlined in a deeper red-orange.
 *
 * tones: CSS variable, character opacity, wash opacity. Indexed by T_*.
 * levels: brightness steps the mask fades through; the first is the "ghost"
 * left under the text.
 * stroke: extra weight around each character, in font sizes.
 */
type Look = {
  tones: [string, number, number][];
  levels: number[];
  stroke: number;
};

const DARK: Look = {
  tones: [
    ["--muted", 0.6, 0],
    ["--ink", 0.6, 0],
    ["--ink", 0.56, 0],
    ["--ink", 0.96, 0],
    ["--fire-mid", 0.8, 0],
    ["--accent-base", 1, 0],
    ["--muted", 0.5, 0],
  ],
  levels: [0.08, 0.13, 0.2, 0.3, 0.42, 0.54, 0.67, 0.8, 0.91, 1],
  stroke: 0,
};

const LIGHT: Look = {
  tones: [
    ["--muted", 0.82, 0],
    ["--ink", 0.85, 0],
    ["--ink", 0.76, 0],
    ["--ink", 1, 0.1],
    ["--accent", 1, 0.2],
    ["--accent-base", 1, 0.3],
    ["--muted", 1, 0.12],
  ],
  levels: [0.04, 0.11, 0.23, 0.38, 0.54, 0.69, 0.82, 0.92, 1, 1],
  stroke: 0.05,
};

const LEVELS = DARK.levels.length;
const TOP = LEVELS - 1;

const pack = (glyph: number, tone: number, level: number) =>
  glyph | (tone << 4) | (level << 8);

/* ── Koi anatomy (all lengths in body lengths) ──────────────────────────── */

const SPINE = 28;
const TAIL_START = 0.68;

// Half-width of the body along its length
const BODY_S = [0, 0.02, 0.06, 0.12, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.78, 1];
const BODY_W = [
  0.022, 0.047, 0.07, 0.086, 0.099, 0.103, 0.096, 0.081, 0.06, 0.037, 0.022, 0,
];

// Sampled once so the hot loop is a table read
const WIDTH_STEPS = 256;
const WIDTH = new Float32Array(WIDTH_STEPS + 1);
for (let n = 0, i = 1; n <= WIDTH_STEPS; n++) {
  const s = n / WIDTH_STEPS;
  while (i < BODY_S.length - 1 && s > BODY_S[i]) i++;
  const k = (s - BODY_S[i - 1]) / (BODY_S[i] - BODY_S[i - 1]);
  WIDTH[n] = BODY_W[i - 1] + (BODY_W[i] - BODY_W[i - 1]) * k;
}

// Paired fins: root along body, root offset, length, spread, sweep from "back",
// and how far the tip curls towards the tail
const FINS = [
  { s: 0.19, root: 0.07, len: 0.25, spread: 0.5, sweep: 1.12, curl: 0.42 },
  { s: 0.5, root: 0.055, len: 0.14, spread: 0.42, sweep: 0.72, curl: 0.34 },
];
const FIN_VALUES = 4; // root x/y, axis x/y

// Patches: centre along, centre across (-1 to 1), radius along, across, tone
type Patch = [number, number, number, number, number];
const PATTERNS: Patch[][] = [
  // Kohaku: white with orange saddles
  [
    [0.11, 0.05, 0.055, 0.75, T_PATCH],
    [0.33, 0.4, 0.1, 1.05, T_PATCH],
    [0.57, -0.35, 0.075, 1.25, T_PATCH],
  ],
  // Sanke: one broad saddle and grey ink spots
  [
    [0.2, -0.3, 0.1, 0.95, T_PATCH],
    [0.4, 0.5, 0.045, 0.6, T_SUMI],
    [0.5, -0.45, 0.05, 0.6, T_SUMI],
    [0.62, 0.3, 0.04, 0.8, T_SUMI],
  ],
  // Tancho: plain, with a single crown
  [[0.115, 0, 0.05, 0.62, T_PATCH]],
  // Utsuri: grey bands with a touch of orange
  [
    [0.1, 0.5, 0.06, 0.7, T_SUMI],
    [0.29, -0.2, 0.06, 1.3, T_SUMI],
    [0.45, 0.45, 0.06, 0.9, T_PATCH],
    [0.61, 0, 0.05, 1.4, T_SUMI],
  ],
];

/** size, pattern, start on the loop, distance from the edge, pace */
const SCHOOL = [
  { size: 1, pattern: 0, start: 3.75, lane: 0.3, pace: 1 },
  { size: 0.82, pattern: 1, start: 0.72, lane: 0.34, pace: 1.08 },
  { size: 0.62, pattern: 2, start: 5.35, lane: 0.42, pace: 1.18 },
  { size: 0.7, pattern: 3, start: 2.2, lane: 0.36, pace: 1.1 },
];

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smooth(v: number) {
  const k = clamp(v, 0, 1);
  return k * k * (3 - 2 * k);
}

/* ── Simulation ─────────────────────────────────────────────────────────── */

type Rect = { x0: number; y0: number; x1: number; y1: number };
type Fish = ReturnType<typeof createFish>;
type Pond = ReturnType<typeof createPond>;

const MAX_RIPPLES = 8;
const RIPPLE_LIFE = 3.4; // seconds
const RIPPLE_SPEED = 78; // px per second

function createFish(index: number, length: number) {
  const kind = SCHOOL[index];
  return {
    index,
    length: length * kind.size,
    patches: PATTERNS[kind.pattern],
    lane: kind.lane,
    pace: kind.pace,
    path: kind.start,
    heading: 0,
    turn: 0,
    speed: 0,
    swim: index * 1.7,
    arrived: false, // reached the pointer, so carry on past it
    // Dragged chain, then the same points with the swimming wave applied
    chainX: new Float32Array(SPINE),
    chainY: new Float32Array(SPINE),
    x: new Float32Array(SPINE),
    y: new Float32Array(SPINE),
    // Unit direction towards the tail at each point
    dirX: new Float32Array(SPINE),
    dirY: new Float32Array(SPINE),
    fin: new Float32Array(FINS.length * 2 * FIN_VALUES),
  };
}

function createPond(
  width: number,
  height: number,
  cellW: number,
  cellH: number,
  before: { time: number; fish: { path: number }[] } | null
) {
  const cols = Math.max(1, Math.ceil(width / cellW));
  const rows = Math.max(1, Math.ceil(height / cellH));
  const cells = cols * rows;
  const narrow = width < 700;
  const count = narrow ? 2 : width < 1700 ? 3 : 4;
  const length = narrow
    ? clamp(width * 0.5, 150, 260)
    : clamp(Math.min(width * 0.28, height * 0.5), 220, 465);

  const pond = {
    width,
    height,
    cellW,
    cellH,
    cols,
    rows,
    narrow,
    frame: 0,
    time: before ? before.time : 0,
    water: new Uint16Array(cells),
    cells: new Uint16Array(cells),
    drawn: new Uint16Array(cells).fill(0xffff), // nothing painted yet
    mask: new Float32Array(cells).fill(1), // brightness allowed for a koi
    calm: new Float32Array(cells).fill(1), // same for water, drops to none
    grain: new Float32Array(cells), // fixed noise that thins characters out
    swell: new Float32Array(cols),
    chop: new Float32Array(cells), // fixed bend in the wave lines
    fish: Array.from({ length: count }, (_, i) => createFish(i, length)),
    aimX: 0,
    aimY: 0,
    pointerOn: false,
    pointerX: 0,
    pointerY: 0,
    pointerOpen: 0, // fades the pull out over the text, so koi stay in view
    rippleX: new Float32Array(MAX_RIPPLES),
    rippleY: new Float32Array(MAX_RIPPLES),
    ripplePower: new Float32Array(MAX_RIPPLES),
    rippleAge: new Float32Array(MAX_RIPPLES).fill(RIPPLE_LIFE),
    rippleNext: 0,
    nextDrop: 2.5, // seconds until the next small drop falls by itself
    lure: 0, // seconds of interest left in the last tap
    lureX: 0,
    lureY: 0,
    lured: 0,
  };

  let seed = 7;
  for (let c = 0; c < cells; c++) {
    seed = (seed * 48271) % 2147483647;
    pond.grain[c] = seed / 2147483647;
    const cx = (c % cols) * cellW;
    const cy = Math.floor(c / cols) * cellH;
    pond.chop[c] = 0.7 * Math.sin(cx * 0.01 + cy * 0.014);
  }

  for (const f of pond.fish) {
    const old = before?.fish[f.index];
    if (old) f.path = old.path;
    loopPoint(pond, f, f.path);
    const x = pond.aimX;
    const y = pond.aimY;
    loopPoint(pond, f, f.path + 0.05);
    f.heading = Math.atan2(pond.aimY - y, pond.aimX - x);
    const gap = f.length / (SPINE - 1);
    for (let i = 0; i < SPINE; i++) {
      f.chainX[i] = x - i * gap * Math.cos(f.heading);
      f.chainY[i] = y - i * gap * Math.sin(f.heading);
    }
  }
  // Settle into natural curves so the first frame already looks alive
  for (let i = 0; i < 60; i++) stepPond(pond, 1 / 30);
  return pond;
}

/**
 * Where a fish is heading. Wide ponds: a rounded loop around the text, so the
 * activity stays near the edges. Narrow ponds: a figure of eight in the open
 * water above (even fish) or below (odd fish) the text.
 */
function loopPoint(p: Pond, f: Fish, u: number) {
  const { width: w, height: h } = p;
  const c = Math.cos(u);
  const s = Math.sin(u);
  if (p.narrow) {
    const band = clamp(h * 0.13, 60, 120);
    p.aimX = w / 2 + c * w * 0.42;
    p.aimY = (f.index % 2 ? h - band * 0.95 : band * 0.8) + 2 * s * c * band * 0.45;
    return;
  }
  const drift = 1 + 0.35 * Math.sin(p.time * 0.05 + f.index * 2.1);
  const inset = f.length * f.lane * drift;
  p.aimX = w / 2 + Math.sign(c) * Math.pow(Math.abs(c), 0.62) * (w / 2 - inset);
  p.aimY = h / 2 + Math.sign(s) * Math.pow(Math.abs(s), 0.62) * (h / 2 - inset);
}

function addRipple(p: Pond, x: number, y: number, power: number) {
  const i = p.rippleNext;
  p.rippleX[i] = x;
  p.rippleY[i] = y;
  p.ripplePower[i] = power;
  p.rippleAge[i] = 0;
  p.rippleNext = (i + 1) % MAX_RIPPLES;
}

function tapWater(p: Pond, x: number, y: number) {
  addRipple(p, x, y, 1);
  let best = Infinity;
  for (const f of p.fish) {
    const d = (f.chainX[0] - x) ** 2 + (f.chainY[0] - y) ** 2;
    if (d < best) {
      best = d;
      p.lured = f.index;
    }
  }
  p.lure = 3.5;
  p.lureX = x;
  p.lureY = y;
}

function stepPond(p: Pond, dt: number) {
  p.time += dt;
  for (let i = 0; i < MAX_RIPPLES; i++) {
    if (p.rippleAge[i] < RIPPLE_LIFE) p.rippleAge[i] += dt;
  }
  if (p.lure > 0) p.lure -= dt;

  p.nextDrop -= dt;
  if (p.nextDrop <= 0) {
    p.nextDrop = 2.6 + Math.random() * 3.5;
    // Towards either side, where there is open water
    const side = Math.random() * 0.26;
    const x = p.width * (Math.random() < 0.5 ? side : 1 - side);
    addRipple(p, x, p.height * (0.08 + Math.random() * 0.8), 0.55);
  }
  for (let i = 0; i < p.fish.length; i++) stepFish(p, p.fish[i], dt);
}

function stepFish(p: Pond, f: Fish, dt: number) {
  const { length: len, chainX, chainY, x, y } = f;
  const hx = chainX[0];
  const hy = chainY[0];

  // Chase a point that runs ahead along the loop
  const ahead = len * (p.narrow ? 0.3 : 0.5);
  for (let i = 0; i < 16; i++) {
    loopPoint(p, f, f.path);
    if ((p.aimX - hx) ** 2 + (p.aimY - hy) ** 2 > ahead * ahead) break;
    f.path = (f.path + 0.03) % TAU;
  }
  let vx = p.aimX - hx;
  let vy = p.aimY - hy;
  let m = Math.sqrt(vx * vx + vy * vy) || 1;
  vx /= m;
  vy /= m;
  let cruise = len * 0.115 * f.pace * (1 + 0.16 * Math.sin(p.time * 0.4 + f.index));

  // A tap calls the nearest koi; the pointer only bends the course of others
  if (p.lure > 0 && p.lured === f.index) {
    const dx = p.lureX - hx;
    const dy = p.lureY - hy;
    m = Math.sqrt(dx * dx + dy * dy) || 1;
    if (m < len * 0.2) p.lure = 0;
    vx = vx * 0.2 + dx / m;
    vy = vy * 0.2 + dy / m;
    cruise *= 1.7;
  } else if (p.pointerOn) {
    const dx = p.pointerX - hx;
    const dy = p.pointerY - hy;
    m = Math.sqrt(dx * dx + dy * dy) || 1;
    if (m < len * 0.25) f.arrived = true;
    else if (m > len * 0.8) f.arrived = false;
    const pull = f.arrived ? 0 : 1.5 * p.pointerOpen * (1 - m / (len * 2));
    if (pull > 0) {
      vx += (dx / m) * pull;
      vy += (dy / m) * pull;
      cruise *= 1.15;
    }
  }

  // Keep clear of the others: head, middle and tail of each
  for (let i = 0; i < p.fish.length; i++) {
    const other = p.fish[i];
    if (other === f) continue;
    const room = (len + other.length) * 0.36;
    for (let k = 0; k < SPINE; k += 9) {
      const dx = hx - other.chainX[k];
      const dy = hy - other.chainY[k];
      m = Math.sqrt(dx * dx + dy * dy) || 1;
      if (m >= room) continue;
      const push = 1.3 * (1 - m / room);
      vx += (dx / m) * push;
      vy += (dy / m) * push;
    }
  }

  // Soft banks: a koi may brush the edge but not leave
  const bank = len * 0.3;
  vx += 1.6 * (Math.max(0, 1 - hx / bank) - Math.max(0, 1 - (p.width - hx) / bank));
  vy += 1.6 * (Math.max(0, 1 - hy / bank) - Math.max(0, 1 - (p.height - hy) / bank));

  let diff = Math.atan2(vy, vx) - f.heading;
  diff -= TAU * Math.round(diff / TAU);
  const limit = f.speed / (len * 0.27); // radius of the tightest turn
  f.turn += (clamp(diff * 0.9, -limit, limit) - f.turn) * Math.min(1, dt * 2.4);
  f.heading += f.turn * dt;
  f.speed += (cruise - f.speed) * Math.min(1, dt * 1.2);
  f.swim = (f.swim + dt * (1.5 + (f.speed / len) * 11)) % TAU;

  chainX[0] = hx + Math.cos(f.heading) * f.speed * dt;
  chainY[0] = hy + Math.sin(f.heading) * f.speed * dt;
  const gap = len / (SPINE - 1);
  for (let i = 1; i < SPINE; i++) {
    const dx = chainX[i] - chainX[i - 1];
    const dy = chainY[i] - chainY[i - 1];
    const k = gap / (Math.sqrt(dx * dx + dy * dy) || 1);
    chainX[i] = chainX[i - 1] + dx * k;
    chainY[i] = chainY[i - 1] + dy * k;
  }

  // Travelling wave: almost still at the head, widest at the tail
  for (let i = 0; i < SPINE; i++) {
    const a = i === 0 ? 0 : i - 1;
    const b = i === SPINE - 1 ? i : i + 1;
    const dx = chainX[b] - chainX[a];
    const dy = chainY[b] - chainY[a];
    m = Math.sqrt(dx * dx + dy * dy) || 1;
    const s = i / (SPINE - 1);
    const off = len * (0.006 + 0.068 * s * s) * Math.sin(f.swim - s * TAU * 0.85);
    x[i] = chainX[i] - (dy / m) * off;
    y[i] = chainY[i] + (dx / m) * off;
  }

  for (let i = 0; i < SPINE; i++) {
    const a = i === 0 ? 0 : i - 1;
    const b = i === SPINE - 1 ? i : i + 1;
    const dx = x[b] - x[a];
    const dy = y[b] - y[a];
    m = Math.sqrt(dx * dx + dy * dy) || 1;
    f.dirX[i] = dx / m;
    f.dirY[i] = dy / m;
  }

  // Fins row gently
  let o = 0;
  for (let n = 0; n < FINS.length; n++) {
    const fin = FINS[n];
    const i = Math.round(fin.s * (SPINE - 1));
    const bx = f.dirX[i];
    const by = f.dirY[i];
    const back = Math.atan2(by, bx);
    for (let side = -1; side <= 1; side += 2) {
      const row = 0.2 * Math.sin(f.swim + n * 1.4 + (side > 0 ? 0.7 : 0));
      const angle = back + side * (fin.sweep + row);
      f.fin[o++] = x[i] - by * side * fin.root * len;
      f.fin[o++] = y[i] + bx * side * fin.root * len;
      f.fin[o++] = Math.cos(angle);
      f.fin[o++] = Math.sin(angle);
    }
  }
}

/* ── Drawing into the cell grid ─────────────────────────────────────────── */

/** Readability mask, rebuilt only when the pond or the text changes size. */
function buildMask(p: Pond, rects: Rect[]) {
  const { cols, rows, cellW, cellH, width: w, height: h } = p;
  const feather = clamp(w * 0.052, 28, 95);
  const shore = Math.min(110, h * 0.13); // melt into the next section
  for (let r = 0, c = 0; r < rows; r++) {
    const cy = (r + 0.5) * cellH;
    const edge = smooth((h - cy) / shore);
    for (let q = 0; q < cols; q++, c++) {
      const cx = (q + 0.5) * cellW;
      let open = 1;
      for (let i = 0; i < rects.length; i++) {
        const b = rects[i];
        const dx = Math.max(b.x0 - cx, 0, cx - b.x1);
        const dy = Math.max(b.y0 - cy, 0, cy - b.y1);
        const d = Math.sqrt(dx * dx + dy * dy);
        // Multiplying the fields rounds off the corners between rectangles
        open *= smooth((d - cellH * 0.6) / feather);
      }
      p.mask[c] = open * edge;
      const side = Math.min(1, Math.abs(cx - w / 2) / (w * 0.42));
      p.calm[c] = open * edge * (0.6 + 0.4 * side);
    }
  }
}

/** Broken wave crests. A third of the rows are refreshed each frame. */
function buildWater(p: Pond, everyRow: boolean) {
  const { cols, rows, cellW, cellH, water, calm, grain, swell, chop, time: t } = p;
  for (let q = 0; q < cols; q++) {
    const cx = q * cellW;
    swell[q] =
      1.5 * Math.sin(cx * 0.0056 + t * 0.14) + 0.5 * Math.sin(cx * 0.017 - t * 0.2);
  }
  const step = everyRow ? 1 : 3;
  for (let r = everyRow ? 0 : p.frame % 3; r < rows; r += step) {
    const cy = r * cellH;
    const lift = cy * 0.064 + t * 0.32;
    const drift =
      cy * 0.019 - t * 0.12 + 2 * Math.sin(cy * 0.011 + t * 0.05);
    let c = r * cols;
    for (let q = 0; q < cols; q++, c++) {
      const open = calm[c];
      water[c] = 0;
      if (open < 0.04) continue;
      const crest = Math.sin(lift + swell[q] + chop[c]);
      if (crest < 0.7) continue;
      const gust = 0.5 + 0.5 * Math.sin(q * cellW * 0.0105 + drift);
      const power = open * (0.18 + 0.82 * gust);
      if (grain[c] > power * 1.25) continue;
      const g = crest > 0.94 ? G_TILDE : crest > 0.83 ? G_DASH : G_DOT;
      water[c] = pack(g, T_WATER, 2 * Math.round(power * 3.5));
    }
  }
}

function buildRipples(p: Pond) {
  const { cols, rows, cellW, cellH, cells, calm, mask } = p;
  for (let i = 0; i < MAX_RIPPLES; i++) {
    const age = p.rippleAge[i];
    if (age >= RIPPLE_LIFE) continue;
    const rx = p.rippleX[i];
    const ry = p.rippleY[i];
    const front = age * RIPPLE_SPEED;
    const fade = p.ripplePower[i] * (1 - age / RIPPLE_LIFE);
    const reach = front + 12;
    const q0 = clamp(Math.floor((rx - reach) / cellW), 0, cols);
    const q1 = clamp(Math.ceil((rx + reach) / cellW), 0, cols);
    const r0 = clamp(Math.floor((ry - reach) / cellH), 0, rows);
    const r1 = clamp(Math.ceil((ry + reach) / cellH), 0, rows);
    for (let r = r0; r < r1; r++) {
      const dy = (r + 0.5) * cellH - ry;
      for (let q = q0; q < q1; q++) {
        const dx = (q + 0.5) * cellW - rx;
        const d2 = dx * dx + dy * dy;
        if (d2 > reach * reach) continue;
        const d = Math.sqrt(d2);
        // Leading ring plus a fainter one trailing behind it
        const ring = Math.max(
          1 - Math.abs(d - front) / 9,
          0.6 - Math.abs(d - front + 30) / 11
        );
        const c = r * cols + q;
        const power = ring * fade * calm[c];
        if (power < 0.07) continue;
        const g = power > 0.5 ? 5 : power > 0.3 ? 4 : power > 0.16 ? 3 : 1;
        cells[c] = pack(g, T_RIPPLE, Math.round(mask[c] * (3 + 6 * power)));
      }
    }
  }
}

/** Fan of rays from a fin root. `side` is 0 or 1: which flank to look at. */
function finDensity(f: Fish, side: number, x: number, y: number) {
  const len = f.length;
  for (let n = 0; n < FINS.length; n++) {
    const fin = FINS[n];
    const reach = fin.len * len;
    const o = (n * 2 + side) * FIN_VALUES;
    const dx = x - f.fin[o];
    const dy = y - f.fin[o + 1];
    const u = (dx * f.fin[o + 2] + dy * f.fin[o + 3]) / reach;
    if (u < -0.12 || u > 1) continue;
    const curl = (side ? 1 : -1) * fin.curl * u * u;
    const v = (dy * f.fin[o + 2] - dx * f.fin[o + 3]) / reach + curl;
    const across = v / ((u + 0.16) * fin.spread);
    if (across < -1 || across > 1) continue;
    if (u * u + v * v > 1 - 0.35 * across * across) continue;
    return 0.6 - 0.34 * u + 0.11 * Math.cos(across * 11);
  }
  return 0;
}

/** Forked, trailing tail at a point along (s) and across (d) the spine. */
function tailDensity(s: number, d: number) {
  if (s < TAIL_START) return 0;
  const u = (s - TAIL_START) / (1 - TAIL_START);
  const a = Math.abs(d);
  const outer = 0.028 + 0.142 * u * Math.sqrt(u);
  if (a > outer || a < 0.23 * (u - 0.4)) return 0;
  return 0.7 - 0.36 * u + 0.1 * Math.cos((d / outer) * 12);
}

// Quarter-cell steps from the middle of a cell to its four sample points
const SUB_X = [-0.25, 0.25, -0.25, 0.25];
const SUB_Y = [-0.25, -0.25, 0.25, 0.25];

function buildFish(p: Pond, f: Fish) {
  const { cols, rows, cellW, cellH, cells, mask, grain } = p;
  const { length: len, x, y, dirX, dirY, patches } = f;
  const gapPx = len / (SPINE - 1);

  let y0 = Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < SPINE; i++) {
    if (y[i] < y0) y0 = y[i];
    if (y[i] > y1) y1 = y[i];
  }
  const pad = len * 0.28; // furthest a fin tip gets from the spine
  const farthest = pad * pad;
  const bodyReach = (len * 0.18 + cellH) ** 2;
  const rim = (cellH * 0.75) / len; // cells this near an outline get 4 samples
  const r0 = clamp(Math.floor((y0 - pad) / cellH), 0, rows);
  const r1 = clamp(Math.ceil((y1 + pad) / cellH), 0, rows);

  for (let r = r0; r < r1; r++) {
    const cy = (r + 0.5) * cellH;

    // Stretch of this row that can touch the fish
    let x0 = Infinity;
    let x1 = -Infinity;
    for (let i = 0; i < SPINE; i += 3) {
      const span = farthest - (cy - y[i]) ** 2;
      if (span <= 0) continue;
      const half = Math.sqrt(span);
      if (x[i] - half < x0) x0 = x[i] - half;
      if (x[i] + half > x1) x1 = x[i] + half;
    }
    if (x0 > x1) continue;
    const q0 = clamp(Math.floor(x0 / cellW), 0, cols);
    const q1 = clamp(Math.ceil(x1 / cellW), 0, cols);
    let near = 0;

    for (let q = q0; q < q1; q++) {
      const cx = (q + 0.5) * cellW;

      // Nearest spine point: a full look every few cells, then follow the
      // spine along its own direction from there
      if (((q - q0) & 3) === 0) {
        let nearD = Infinity;
        for (let i = 0; i < SPINE; i += 3) {
          const dx = cx - x[i];
          const dy = cy - y[i];
          const d = dx * dx + dy * dy;
          if (d < nearD) {
            nearD = d;
            near = i;
          }
        }
      }
      let px = cx - x[near];
      let py = cy - y[near];
      for (let pass = 0; pass < 2; pass++) {
        const hop = Math.round((px * dirX[near] + py * dirY[near]) / gapPx);
        if (hop === 0) break;
        near = clamp(near + hop, 0, SPINE - 1);
        px = cx - x[near];
        py = cy - y[near];
      }
      const nearD = px * px + py * py;
      if (nearD > farthest) continue;

      // Project the cell onto the spine there: s along it, d signed across it
      const ux = dirX[near];
      const uy = dirY[near];
      const s0 = near / (SPINE - 1) + (px * ux + py * uy) / len;
      const d0 = (ux * py - uy * px) / len;
      const side = d0 < 0 ? 0 : 1;

      let density = 0;
      let onBody = 0;
      let gap = 1; // how far outside the body outline
      if (nearD > bodyReach) {
        // Open water or a fin tip: two samples across the cell will do
        const ox = cellW * 0.25;
        const oy = cellH * 0.25;
        density =
          (finDensity(f, side, cx - ox, cy - oy) +
            finDensity(f, side, cx + ox, cy + oy)) /
          2;
      } else {
        const half0 = s0 < 0 || s0 > 1 ? 0 : WIDTH[(s0 * WIDTH_STEPS) | 0];
        gap = Math.abs(d0) - half0;
        if (gap < -rim && s0 > 0.03) {
          // Well inside the body: one sample is enough
          const across = d0 / half0;
          density = 0.5 + 0.5 * Math.sqrt(1 - across * across);
          onBody = 4;
        } else {
          for (let k = 0; k < 4; k++) {
            const ox = SUB_X[k] * cellW;
            const oy = SUB_Y[k] * cellH;
            const s = s0 + (ox * ux + oy * uy) / len;
            const d = d0 + (ux * oy - uy * ox) / len;
            const half = s < 0 || s > 1 ? 0 : WIDTH[(s * WIDTH_STEPS) | 0];
            const off = Math.abs(d);
            if (off < half) {
              const across = d / half;
              density += 0.5 + 0.5 * Math.sqrt(1 - across * across);
              onBody++;
            } else {
              const tail = s > 1 ? 0 : tailDensity(s, d);
              density += tail > 0 ? tail : finDensity(f, side, cx + ox, cy + oy);
            }
          }
          density /= 4;
        }
      }

      const c = r * cols + q;
      const open = mask[c];
      // Under the text a koi is a ghost: fewer, lighter characters
      const g = Math.round(density * (0.6 + 0.4 * open) * RAMP_MAX);
      if (g < 1) {
        // A sliver of still water around the body keeps the outline clean
        if (gap * len < cellH) cells[c] = 0;
        continue;
      }
      if (open < 0.3 && grain[c] > 0.55 + open * 1.5) {
        cells[c] = 0;
        continue;
      }
      const level = Math.round(open * TOP);
      if (onBody < 2) {
        cells[c] = pack(g, T_FIN, level);
        continue;
      }
      const s = clamp(s0, 0, 1);
      const half = WIDTH[(s * WIDTH_STEPS) | 0];
      const across = clamp(d0 / (half || 1), -1, 1);
      let tone = T_BODY;
      let best = 0;
      const wobble = 0.16 * Math.sin(s * 43 + across * 4);
      for (let i = 0; i < patches.length; i++) {
        const patch = patches[i];
        const e = (s - patch[0]) / patch[2];
        const n = (across - patch[1]) / patch[3];
        const v = 1 - e * e - n * n + wobble;
        if (v > best) {
          best = v;
          tone = v < 0.2 && patch[4] === T_PATCH ? T_EDGE : patch[4];
        }
      }
      // Dorsal fin: a lighter seam down the back
      const seam = s > 0.34 && s < 0.62 && Math.abs(d0) * len < cellH * 0.42;
      cells[c] = pack(seam ? Math.max(1, g - 3) : g, tone, level);
    }
  }

  // Eyes, one on each side of the head
  for (let side = -1; side <= 1; side += 2) {
    const q = Math.floor((x[2] - dirY[2] * side * len * 0.043) / cellW);
    const r = Math.floor((y[2] + dirX[2] * side * len * 0.043) / cellH);
    if (q >= 0 && q < cols && r >= 0 && r < rows) cells[r * cols + q] = 0;
  }
}

function buildFrame(p: Pond, everyRow = false) {
  p.frame++;
  buildWater(p, everyRow);
  p.cells.set(p.water);
  buildRipples(p);
  // Smallest first, so a larger koi passes over a smaller one
  for (let i = p.fish.length - 1; i >= 0; i--) buildFish(p, p.fish[i]);
}

/* ── Canvas ─────────────────────────────────────────────────────────────── */

/** Every glyph in every colour and brightness, on the paper colour. */
function buildAtlas(fontFamily: string, fontPx: number, dpr: number) {
  const canvas = document.createElement("canvas");
  // Not an opaque context: that would switch on coloured subpixel smoothing
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const css = getComputedStyle(document.documentElement);
  const dark = document.documentElement.classList.contains("dark");
  const look = dark ? DARK : LIGHT;
  const face = `600 ${fontPx * dpr}px ${fontFamily}`;
  ctx.font = face;
  const w = Math.max(1, Math.round(ctx.measureText("M").width * 1.04));
  const h = Math.max(1, Math.round(fontPx * 0.98 * dpr));
  canvas.width = w * GLYPHS.length;
  canvas.height = h * look.tones.length * LEVELS;
  const paper = css.getPropertyValue("--paper").trim() || "#ffffff";
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = face; // resizing a canvas resets its state
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = look.stroke * fontPx * dpr;
  look.tones.forEach(([name, ink, wash], tone) => {
    ctx.fillStyle = css.getPropertyValue(name).trim() || "#888888";
    ctx.strokeStyle = ctx.fillStyle;
    look.levels.forEach((level, n) => {
      const top = (tone * LEVELS + n) * h;
      if (wash > 0) {
        ctx.globalAlpha = level * wash;
        ctx.fillRect(w, top, canvas.width - w, h); // not the blank glyph
      }
      ctx.globalAlpha = level * ink;
      for (let i = 1; i < GLYPHS.length; i++) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(i * w, top, w, h);
        ctx.clip();
        ctx.fillText(GLYPHS[i], (i + 0.5) * w, top + h * 0.5);
        if (look.stroke > 0) {
          ctx.strokeText(GLYPHS[i], (i + 0.5) * w, top + h * 0.5);
        }
        ctx.restore();
      }
    });
  });
  return { canvas, w, h, dpr, fontPx };
}

export default function AsciiKoi({ paused = false }: { paused?: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  const syncRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
    syncRef.current?.();
  }, [paused]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const area = host?.closest("section");
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!host || !canvas || !area || !ctx) return;

    const avoid = Array.from(
      area.querySelectorAll<HTMLElement>("[data-koi-avoid]")
    );
    let pond: Pond | null = null;
    let atlas: ReturnType<typeof buildAtlas> = null;
    let raf = 0;
    let last = 0;
    let visible = false;

    const paint = () => {
      if (!pond || !atlas) return;
      const { cols, rows, cells, drawn } = pond;
      const { canvas: sheet, w, h } = atlas;
      for (let r = 0, c = 0; r < rows; r++) {
        for (let q = 0; q < cols; q++, c++) {
          const cell = cells[c];
          if (cell === drawn[c]) continue;
          drawn[c] = cell;
          const row = ((cell >> 4) & 15) * LEVELS + (cell >> 8);
          ctx.drawImage(sheet, (cell & 15) * w, row * h, w, h, q * w, r * h, w, h);
        }
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const elapsed = now - last;
      if (elapsed < FRAME_MS - 3) return; // slack for uneven rAF timing
      last = now;
      if (!pond) return;
      stepPond(pond, Math.min(elapsed / 1000, 0.06));
      buildFrame(pond);
      paint();
    };

    // The only place the loop starts or stops
    const sync = () => {
      const run =
        pond !== null && visible && !document.hidden && !pausedRef.current;
      if (run && raf === 0) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      } else if (!run && raf !== 0) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    // The text sits in a layer that scroll animations move, so measure it
    // against that layer, which has the same box as the pond when at rest.
    const measureText = () => {
      if (!pond) return;
      const rects = avoid.map((el) => {
        const layer = (el.closest("[data-koi-layer]") ?? area).getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return {
          x0: box.left - layer.left,
          y0: box.top - layer.top,
          x1: box.right - layer.left,
          y1: box.bottom - layer.top,
        };
      });
      buildMask(pond, rects);
    };

    const refresh = () => {
      if (!pond) return;
      buildFrame(pond, true);
      paint();
    };

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (width === 0 || height === 0) return;
      const dpr = Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(MAX_PIXELS / (width * height))
      );
      const fontPx = clamp(width / 132, 9.5, 12.5);
      const same =
        pond && atlas && atlas.dpr === dpr && pond.width === width && pond.height === height;
      if (!same) {
        if (!atlas || atlas.dpr !== dpr || atlas.fontPx !== fontPx) {
          atlas = buildAtlas(getComputedStyle(canvas).fontFamily, fontPx, dpr);
        }
        if (!atlas) return;
        canvas.width = Math.ceil(width * dpr);
        canvas.height = Math.ceil(height * dpr);
        // Exact multiple of device pixels, so characters are not resampled
        canvas.style.width = `${canvas.width / dpr}px`;
        canvas.style.height = `${canvas.height / dpr}px`;
        pond = createPond(width, height, atlas.w / dpr, atlas.h / dpr, pond);
      }
      measureText();
      refresh();
      canvas.style.opacity = "1";
      sync();
    };

    const recolour = () => {
      if (!pond || !atlas) return;
      atlas = buildAtlas(getComputedStyle(canvas).fontFamily, atlas.fontPx, atlas.dpr);
      pond.drawn.fill(0xffff);
      paint();
    };

    const onMove = (e: PointerEvent) => {
      if (!pond) return;
      const box = host.getBoundingClientRect();
      pond.pointerOn = true;
      pond.pointerX = e.clientX - box.left;
      pond.pointerY = e.clientY - box.top;
      const q = clamp(Math.floor(pond.pointerX / pond.cellW), 0, pond.cols - 1);
      const r = clamp(Math.floor(pond.pointerY / pond.cellH), 0, pond.rows - 1);
      pond.pointerOpen = pond.mask[r * pond.cols + q];
    };
    const onLeave = () => {
      if (pond) pond.pointerOn = false;
    };
    const onClick = (e: MouseEvent) => {
      if (!pond || pausedRef.current) return;
      if ((e.target as Element).closest("a, button, [data-koi-avoid]")) return;
      const box = host.getBoundingClientRect();
      tapWater(pond, e.clientX - box.left, e.clientY - box.top);
    };

    const resizeObserver = new ResizeObserver(resize);
    const viewObserver = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    });
    const themeObserver = new MutationObserver(recolour);

    // Wait for the hero text to paint before doing any work
    const start = window.setTimeout(() => {
      syncRef.current = sync;
      resizeObserver.observe(host); // fires once straight away
      avoid.forEach((el) => resizeObserver.observe(el)); // late fonts, wrapping
      viewObserver.observe(host);
      themeObserver.observe(document.documentElement, {
        attributeFilter: ["class"],
      });
      document.addEventListener("visibilitychange", sync);
      area.addEventListener("pointermove", onMove, { passive: true });
      area.addEventListener("pointerleave", onLeave);
      area.addEventListener("pointercancel", onLeave);
      area.addEventListener("click", onClick);
    }, 350);

    return () => {
      window.clearTimeout(start);
      cancelAnimationFrame(raf);
      raf = 0;
      pond = null;
      syncRef.current = null;
      resizeObserver.disconnect();
      viewObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
      area.removeEventListener("pointercancel", onLeave);
      area.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <div ref={hostRef} aria-hidden className="absolute inset-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        className="block font-mono opacity-0 transition-opacity duration-1000 ease-out"
      />
    </div>
  );
}
