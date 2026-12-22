// Lesson 1 scene: a long walk through deep jungle at a misty green dawn. Three overgrown Khmer ruins take turns
// as the sight to see (a sanctuary with one great tower, a fallen temple spilling its blocks, a long gallery between two towers),
// with trees and streams between them. Flat silhouettes in layers, hazier the further away, as in Lesson 2.
import { SANCTUARY, FALLEN_TEMPLE, GALLERY } from './forest-ruins.js';
export const FOREST_PERIOD = 6144;

export function forestPlan(W, H, P = FOREST_PERIOD, live = null) {   // live: collects the things that move, which are then not baked
  const ramps = {
    sky: [0x16281f, 0x23402d, 0x3b5f3f, 0x5f8250, 0x8ba566, 0xb6c680, 0xdde2a4, 0xf2f6c4],
    far: [0x7d9a66, 0x6a8a5c, 0x587a54], mid: [0x3f6248, 0x34543f],
    near: [0x1c3628, 0x274632, 0x35583a], front: [0x0a1712, 0x10221a, 0x193022, 0x25422a],
    stone: [0x2a463a, 0x527656, 0x1c342c, 0x0a1614], root: [0x687f5c, 0x9eb27a], leaf: [0x142c20, 0x2e5030], moss: [0x708e3e],
    water: [0x3b5f48, 0x6f9060, 0xa8bc7c, 0xe2e8ae], soil: [0x0c1410, 0x18241a, 0x2a3a24, 0x4c5e34],
  };
  const planes = [
    { name: 'play', depth: 0, value: [8, 45] },
    { name: 'bg1', depth: 0.33, parallax: 0.75, value: [6, 40] },
    { name: 'bg2', depth: 0.6, parallax: 0.5, value: [8, 75] },
    { name: 'bg3', depth: 0.85, parallax: 0.25, value: [25, 80] },
    { name: 'sky', depth: 1, parallax: 1e-6, value: [14, 97] },   // it stands still (the engine reads a parallax of 0 as its default 0.05, which would slide the sun along and make it jump at the loop)
  ];
  const par = Object.fromEntries(planes.map((p) => [p.name, p.parallax ?? 1]));
  const lw = (pl) => (pl === 'sky' ? W : P * par[pl] + W);
  const mat = (ramp, body, emis) => ({ role: 'mass', form: { kind: 'flat' }, material: { ramp, body, cast: 'none', ...(emis ? { emis } : {}) } });
  const shapes = [];
  // Everything on a scrolling plane is placed in 0..loop; whatever shows past either end is drawn again one loop over,
  // so the picture at the end of the walk is the picture at its start and the wrap cannot be seen.
  const put = (pl, x0, x1, make) => {
    const L = lw(pl), loop = P * par[pl];
    const at = pl === 'sky' || x1 - x0 >= L ? [0] : [-loop, 0, loop];
    for (const d of at) if (x1 + d > 0 && x0 + d < L) shapes.push({ id: `${pl}-${shapes.length}`, plane: pl, ...make(d, L) });
  };
  const box = (pl, x, y, w, h, m) => { if (h > 0 && w > 0) put(pl, x, x + w, (d, L) => ({ shape: { box: [(x + d) / L, y / H, w / L, h / H] }, ...m })); };
  const ell = (pl, x, y, w, h, m) => put(pl, x, x + w, (d, L) => ({ shape: { box: [(x + d) / L, y / H, w / L, h / H], kind: 'ellipse' }, ...m }));
  const poly = (pl, pts, m) => { const xs = pts.map((p) => p[0]); put(pl, Math.min(...xs), Math.max(...xs), (d, L) => ({ shape: { outline: pts.map(([x, y]) => [(x + d) / L, y / H]) }, ...m })); };
  const rnd = (n) => { n = Math.imul((n + 77) ^ (n >>> 15), 0x45d9f3b); n = Math.imul(n ^ (n >>> 13), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const ri = (n, a, b) => a + Math.floor(rnd(n) * (b - a + 1));
  const TAU = Math.PI * 2, FLOOR = H - 15, GROUND = 122;

  // ---- sky: light coming through the mist, brightest low down, behind the trees
  [[0, 10, 1], [10, 8, 2], [18, 10, 3], [28, 18, 4], [46, 26, 5], [72, H - 72, 6]].forEach(([y, h, b]) => box('sky', 0, y, W, h, mat('sky', b, b * 14)));
  for (const [r, b, e] of [[50, 5, 70], [30, 6, 84], [13, 7, 60]]) ell('sky', W * 0.76 - r * 1.3, 78 - r, r * 2.6, r * 2, mat('sky', b, e));

  // a bumpy edge that closes on itself over the loop: whole waves only
  const edge = (loop, x, seed, amp) => amp * (0.5 * Math.sin((TAU * x * Math.round(loop / 97)) / loop + seed) + 0.3 * Math.sin((TAU * x * Math.round(loop / 37)) / loop + seed * 2) + 0.2 * Math.sin((TAU * x * Math.round(loop / 13)) / loop + seed * 3));
  const bush = (pl, y, amp, seed, m, keep = () => 1) => { const loop = P * par[pl]; for (let x = 0; x < loop; x += 2) { const k = keep(x); if (k <= 0) continue; const t = Math.round(y - k * (amp + edge(loop, x, seed, amp) + rnd(seed * 999 + x) * 2)); box(pl, x, t, 2, H - t, m); } };
  const canopy = (pl, y, amp, seed, m, keep = () => 1) => { const loop = P * par[pl]; for (let x = 0; x < loop; x += 2) box(pl, x, 0, 2, Math.round(keep(x) * (y + edge(loop, x, seed, amp) + rnd(seed * 777 + x) * 4)), m); };
  // a trunk: slightly bent, forking near the top, its foot spreading into buttress roots
  const trunk = (pl, x, w, base, seed, m) => {
    const b = (rnd(seed) - 0.5) * w * 2.2, f = w * (0.9 + rnd(seed + 1) * 0.6), L = [], R = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, y = base * t, c = x + b * Math.sin(t * 2.6), fl = Math.pow(Math.max(0, (t - 0.72) / 0.28), 2.4) * f, half = w * (0.38 + 0.14 * t); L.push([c - half - fl, y]); R.unshift([c + half + fl * 0.8, y]); }
    poly(pl, [...L, ...R], m);
    if (w > 5) { const s = rnd(seed + 2) < 0.5 ? -1 : 1, y = 44 + rnd(seed + 3) * 18; x += b * Math.sin((y / base) * 2.6); poly(pl, [[x, y + w * 0.7], [x + s * w * 1.4, y - 18], [x + s * w * 2.2, 0], [x + s * w * 1.6, 0], [x + s * w * 0.9, y - 18], [x, y - w * 0.4]], m); }
  };
  const vine = (pl, x, len, m, seed) => { for (let y = 0, dx = 0; y < len; y += 5) { dx = Math.round(Math.sin(y * 0.06 + seed) * 2); box(pl, x + dx, y, 1, 5, m); if (rnd(seed + y) < 0.55) box(pl, x + dx + (rnd(seed + y * 3) < 0.5 ? -2 : 1), y + 2, 2, 2, m); } };
  const swag = (pl, x0, x1, y, sag, m) => { for (let x = x0; x < x1; x += 2) { const t = (x - x0) / (x1 - x0); box(pl, x, Math.round(y + sag * 4 * t * (1 - t)), 2, 2, m); } };
  const fern = (pl, x, y, r, m, seed) => { for (let k = 0; k < 7; k++) { const a = Math.PI * (0.08 + 0.14 * k), len = r * (0.75 + rnd(seed + k) * 0.35); for (let s = 0; s <= len; s++) { const t = s / len, px = Math.round(x - Math.cos(a) * s), py = Math.round(y - Math.sin(a) * s + t * t * r * 0.45); box(pl, px, py, 1, 1 + Math.round((1 - t) * 2), m); if (s % 2 === 0 && t > 0.2 && t < 0.9) box(pl, px, py + 1, 1, 3, m); } } };
  const TONE = { s: mat('stone', 0), S: mat('stone', 1), d: mat('stone', 2), o: mat('stone', 3), r: mat('root', 0), R: mat('root', 1), f: mat('leaf', 0), F: mat('leaf', 1), m: mat('moss', 0) };
  const ruin = (rows, cx, base) => { for (const g of rows[0].matchAll(/([rRd])\1*/g)) box('bg2', cx - (rows[0].length >> 1) + g.index, 0, g[0].length, base - rows.length, TONE[g[1]]);   // its tree goes on up into the canopy
    rows.forEach((row, y) => { for (const g of row.matchAll(/([a-zA-Z])\1*/g)) box('bg2', cx - (row.length >> 1) + g.index, base - rows.length + y, g[0].length, 1, TONE[g[1]]); }); };

  // ---- bg3: trees lost in the mist, two depths of them
  const L3 = P * par.bg3;
  for (let x = 0, k = 0; x < L3; k++, x += ri(k + 20, 14, 38)) trunk('bg3', x, ri(k, 2, 4), GROUND, k * 7, mat('far', 0));
  canopy('bg3', 17, 9, 1, mat('far', 0)); bush('bg3', 112, 9, 2, mat('far', 0));
  for (let x = 9, k = 0; x < L3; k++, x += ri(k + 320, 34, 80)) trunk('bg3', x, ri(k + 300, 4, 7), GROUND, k * 7 + 900, mat('far', 2));
  canopy('bg3', 9, 7, 3, mat('far', 2)); bush('bg3', 116, 6, 4, mat('far', 1));

  // ---- bg2: the ruins, each in an opening among big trees
  const L2 = P * par.bg2, SIGHTS = [[SANCTUARY, 880, 96], [FALLEN_TEMPLE, 1480, 104], [GALLERY, 2640, 98]];
  const open = (x) => { let k = 1; for (const [, c, hw] of SIGHTS) k = Math.min(k, Math.max(0, (Math.abs(x - c) - hw) / 60)); return k; };
  const N = mat('near', 1), N2 = mat('near', 2);
  for (const [rows, c] of SIGHTS) ruin(rows, c, GROUND);
  bush('bg2', 121, 7, 5, N2, (x) => 0.2 + 0.8 * open(x));
  for (let x = 24, k = 0; x < L2 - 20; k++, x += ri(k + 520, 52, 120)) if (open(x) > 0.25 && Math.abs(x - 2060) > 70) trunk('bg2', x, ri(k + 500, 8, 15), GROUND + 2, k * 7 + 1700, N);
  canopy('bg2', 24, 10, 6, N, (x) => 0.3 + 0.7 * open(x));
  for (let k = 0; k < 46; k++) { const x = ri(k + 700, 0, L2 - 1); if (open(x) > 0.1) vine('bg2', x, ri(k + 760, 36, 84), N, k * 31); }
  // between the fallen temple and the gallery there is a stretch of forest alone, round one giant tree
  { const x = 2060, m = N; trunk('bg2', x, 30, GROUND + 2, 4242, m);
    for (const [dx, w, h] of [[-62, 40, 9], [-44, 34, 17], [26, 36, 18], [44, 44, 10]]) poly('bg2', [[x + dx, GROUND + 2], [x + dx + w * (dx < 0 ? 0.75 : 0.25), GROUND - h], [x + dx + w, GROUND + 2]], m); }
  // hints of the ruins to come: broken walls, a leaning boundary post with a lotus-bud top, fallen blocks
  const S = TONE.s, SL = TONE.S;
  for (const x of [470, 1130, 2830]) {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6 - r - (r > 1 ? 1 : 0); c++) { box('bg2', x + c * 9 + (r % 2) * 4, GROUND - 6 - r * 6, 8, 5, S); box('bg2', x + c * 9 + (r % 2) * 4, GROUND - 6 - r * 6, 8, 1, SL); }
    poly('bg2', [[x + 66, GROUND], [x + 72, GROUND - 32], [x + 80, GROUND - 31], [x + 75, GROUND]], S); box('bg2', x + 71, GROUND - 34, 11, 3, SL); ell('bg2', x + 72, GROUND - 41, 9, 9, S); box('bg2', x + 76, GROUND - 44, 2, 4, SL);
    box('bg2', x + 90, GROUND - 5, 11, 6, S); box('bg2', x + 90, GROUND - 5, 11, 1, SL);
  }
  bush('bg2', GROUND + 2, 2, 7, N);

  // ---- bg1: (no near trunk where it would stand in front of a ruin at mid screen) the nearest trees, ferns and vines, almost black; a stream in the clearings
  const L1 = P * par.bg1, D = mat('front', 1), D2 = mat('front', 2);
  const streams = [[560, 900], [2060, 2380], [3500, 3860]];
  if (live) live.streams.push(...streams);
  const dry = (x) => { let k = 1; for (const [a, b] of streams) k = Math.min(k, Math.max(0, Math.max(a - x, x - b) / 24)); return k; };
  box('bg1', 0, 127, lw('bg1'), H - 127, D2);
  for (const [a, b] of streams) {
    [[125, 2, 3], [127, 3, 2], [130, 3, 1], [133, 6, 0]].forEach(([y, h, t], i) => box('bg1', a + i * 5, y, b - a - i * 10, h, mat('water', t, t * 14)));
    for (let k = 0; k < 16; k++) box('bg1', ri(k + a, a + 20, b - 40), ri(k + a + 50, 126, 133), ri(k + a + 90, 6, 18), 1, mat('water', k % 3 ? 3 : 0, k % 3 ? 40 : 0));
    for (let k = 0; k < 5; k++) { const x = ri(k + a + 130, a, b - 16); ell('bg1', x, 128 + (k % 3) * 2, ri(k + a + 150, 8, 15), 6, D); }
  }
  bush('bg1', 129, 5, 8, D2, dry);
  for (let x = 330, k = 0; x < L1 - 60; k++, x += ri(k + 920, 300, 480)) if (Math.abs(x - 2930) > 90 && !SIGHTS.some(([, c, hw]) => Math.abs(x - (1.5 * c - 160)) < hw + 40)) trunk('bg1', x, ri(k + 900, 17, 25), 134, k * 7 + 2500, D);
  for (let k = 0; k < 64; k++) { const x = ri(k + 1000, 0, L1 - 1); if (dry(x) === 1) fern('bg1', x, 132, ri(k + 1100, 9, 17), k % 3 ? D : mat('front', 3), k * 11); }
  canopy('bg1', 11, 9, 9, D);
  for (let k = 0; k < 30; k++) { const x = ri(k + 1200, 0, L1 - 1), len = ri(k + 1250, 30, 70), seed = k * 17 + 3; if (live) live.vines.push([x, len, seed]); else vine('bg1', x, len, D, seed); }
  for (let k = 0; k < 9; k++) { const x = Math.round((k * L1) / 9) + ri(k + 1300, 0, 200); swag('bg1', x, x + ri(k + 1320, 70, 130), 8, ri(k + 1340, 10, 20), D); }

  // ---- play: the forest path
  box('play', 0, FLOOR, lw('play'), 15, mat('soil', 1)); box('play', 0, FLOOR, lw('play'), 1, mat('soil', 3)); box('play', 0, FLOOR + 1, lw('play'), 2, mat('soil', 2)); box('play', 0, H - 6, lw('play'), 6, mat('soil', 0));
  for (let x = 0, k = 0; x < P; k++, x += ri(k + 1500, 9, 40)) { box('play', x, FLOOR + ri(k + 1600, 4, 10), ri(k + 1650, 2, 7), 1, mat('soil', k % 2 ? 0 : 2)); if (k % 3 === 0) for (let g = 0; g < 4; g++) box('play', x + g * 2, FLOOR - ri(k * 5 + g, 1, 4), 1, 4, mat('front', 3)); }

  const colors = [...new Set(Object.values(ramps).flat())];
  return { version: 1, size: [W, H], scene: [W + P, H], start: [0, 1], seed: 31, tones: 'local', source: { kind: 'brief' }, palette: { colors, ramps }, planes, shapes,
    light: { key: { azimuth: 95, elevation: 30, behind: true, color: 0xf4f4d0, intensity: 0.9 }, fill: { near: 0.45, far: 0.55 }, haze: { color: 0x9cb47c, from: 0.02, to: 0.12 }, lamps: [], mirrors: [] }, motion: [], regions: [] };
}
