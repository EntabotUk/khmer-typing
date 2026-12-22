// Lesson 4 scene: the way into Angkor Thom at dusk. The end of a stone bridge lined with seated giants, the great gate, the forest behind
// it, a tall tower with a smiling face, and at last the Bayon temple; a stand of trees then leads round to the bridge again.
import { GATE, GIANT_1, GIANT_2, GIANT_3, GIANT_4, WAY_IN, BLOCKS_RIGHT, BLOCKS_LEFT, BLOCKS_FEW, BLOCK_ONE, BLOCK_TWO, FACE_HALL } from './causeway-stones.js';
export const CAUSEWAY_PERIOD = 4992;
const START = 1152;   // the walk sets out this far along the drawing below, with the gate not far ahead

// live: collects the things that move, which are then not baked
export function causewayPlan(W, H, P = CAUSEWAY_PERIOD, live = null) {
  const ramps = {
    sky: [0x1a1838, 0x2a2450, 0x40346c, 0x5e4680, 0x8a5c8a, 0xba7a88, 0xe4a284, 0xf6c890],
    star: [0x8a86b8, 0xd8d0e8],
    cloud: [0x2a2450, 0x40346c, 0x6e4e80, 0xa86c86, 0xd89084],
    stone: [0x1c1628, 0x30263e, 0x4a3b50, 0x6e5762, 0xa27e74, 0xe6b684, 0x4e5e46],   // from joints to the evening light on edges, then moss
    hall: [0x1c1628, 0x2e2a30, 0x4c4a42, 0x6c6a56, 0xa27e74, 0xe6b684],   // the same stone further off: a little greener, as the evening haze would turn it maroon
    tree: [0x4c4270, 0x3a3258, 0x26243c, 0x1c2030],
    moat: [0x1c1a38, 0x2e2850, 0x54406e, 0x8e6284, 0xd8967e, 0xf4c48e],
    near: [0x16121e, 0x1c1628, 0x30263e, 0x4a3b50, 0x6e5762, 0xa27e74],
    wood: [0x16121e, 0x221a2a, 0x342834, 0x5c4246, 0x9a6a58],
    robe: [0x8a3c18, 0xe07820, 0xa8683c],
    earth: [0x17121c, 0x251c28, 0x382a34, 0x54403f, 0x86664f],
    grass: [0x141a22, 0x222c2a, 0x34402e],
    pave: [0x120e1a, 0x221a2a, 0x382c3a, 0x54424c, 0x86685f],
  };
  const planes = [
    { name: 'play', depth: 0, value: [8, 60] },
    { name: 'bg1', depth: 0.33, parallax: 0.75, value: [6, 80] },
    { name: 'bg2', depth: 0.6, parallax: 0.5, value: [8, 80] },
    { name: 'bg3', depth: 0.85, parallax: 0.25, value: [20, 70] },
    { name: 'sky', depth: 1, parallax: 1e-6, value: [12, 90] },   // it stands still (the engine reads a parallax of 0 as its default 0.05)
  ];
  const par = Object.fromEntries(planes.map((p) => [p.name, p.parallax ?? 1]));
  const lw = (pl) => (pl === 'sky' ? W : P * par[pl] + W);
  const mats = {}, mat = (ramp, body, emis = 0) => (mats[`${ramp}${body}/${emis}`] ??= { role: 'mass', form: { kind: 'flat' }, material: { ramp, body, cast: 'none', ...(emis ? { emis } : {}) } });
  const shapes = [];
  // Everything on a scrolling plane is placed in 0..loop and drawn again one loop over, so the wrap cannot be seen.
  const put = (pl, x0, x1, make) => {
    const L = lw(pl), loop = P * par[pl], at = pl === 'sky' || x1 - x0 >= L ? [0] : [-loop, 0, loop];
    for (const d of at) if (x1 + d > 0 && x0 + d < L) shapes.push({ id: `${pl}-${shapes.length}`, plane: pl, ...make(d, L) });
  };
  const box = (pl, x, y, w, h, m) => { if (h > 0 && w > 0) put(pl, x, x + w, (d, L) => ({ shape: { box: [(x + d) / L, y / H, w / L, h / H] }, ...m })); };
  const ell = (pl, x, y, w, h, m) => put(pl, x, x + w, (d, L) => ({ shape: { box: [(x + d) / L, y / H, w / L, h / H], kind: 'ellipse' }, ...m }));
  const rnd = (n) => { n = Math.imul((n + 77) ^ (n >>> 15), 0x45d9f3b); n = Math.imul(n ^ (n >>> 13), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const ri = (n, a, b) => a + Math.floor(rnd(n) * (b - a + 1));
  const TAU = Math.PI * 2, FLOOR = H - 15, SHORE = 105, SEAT = 130;
  const edge = (loop, x, seed, amp) => amp * (0.5 * Math.sin((TAU * x * Math.round(loop / 97)) / loop + seed) + 0.3 * Math.sin((TAU * x * Math.round(loop / 37)) / loop + seed * 2) + 0.2 * Math.sin((TAU * x * Math.round(loop / 13)) / loop + seed * 3));
  // a sheet: a plane drawn dot by dot first, then handed over as runs (the engine paints small shapes over large ones,
  // whatever order they come in, so things that overlap closely are put together here)
  const sheet = (pl) => {
    const loop = P * par[pl], from = START * par[pl], row = loop + 1, S = new Uint8Array(row * H), used = [null], num = new Map();   // S: the number of each dot's material, 0 = nothing
    const dot = (x, y, m) => { if (y < 0 || y >= H) return; let n = num.get(m); if (!n) { n = used.push(m) - 1; num.set(m, n); } S[y * row + ((((x - from) % loop) + loop) % loop)] = n; };
    const fill = (x, y, w, h, m) => { for (let r = Math.round(y); r < Math.round(y + h); r++) for (let q = Math.round(x); q < Math.round(x + w); q++) dot(q, r, m); };
    return { fill, disc: (cx, cy, rx, ry, m) => { for (let r = -ry; r <= ry; r++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (r / ry) ** 2))); fill(cx - w, cy + r, w * 2, 1, m); } },
      rows: (rows, x, foot, ramp) => { const x0 = Math.round(x - Math.max(...rows.map((r) => r.length)) / 2); rows.forEach((row, y) => [...row].forEach((t, q) => { if (t !== ' ') dot(x0 + q, foot - rows.length + y, mat(ramp, +t - 1)); })); },
      done: () => {
        const len = new Uint16Array(row * H);   // the length of the run that starts at each dot
        for (let y = 0; y < H; y++) for (let k = y * row, end = k + loop; k < end;) { const m = S[k]; let n = 1; while (S[k + n] === m && k + n < end) n++; if (m) len[k] = n; k += n; }
        for (let k = 0; k < len.length; k++) { const n = len[k]; if (!n) continue; let h = 1; for (let q; len[q = k + h * row] === n && S[q] === S[k]; h++) len[q] = 0; box(pl, k % row, Math.floor(k / row), n, h, used[S[k]]); }
      } };
  };

  // ---- sky: violet overhead, warm at the horizon, the first stars, long clouds lit from below
  [[0, 16, 0], [16, 14, 1], [30, 14, 2], [44, 13, 3], [57, 12, 4], [69, 11, 5], [80, 10, 6], [90, H - 90, 7]].forEach(([y, h, b]) => box('sky', 0, y, W, h, mat('sky', b, b * 13)));
  for (let k = 0; k < 34; k++) box('sky', ri(k + 10, 0, W - 1), ri(k + 60, 2, 44), 1, 1, mat('star', k % 3 ? 0 : 1, k % 3 ? 30 : 90));
  for (let k = 0; k < 11; k++) {
    const y = ri(k + 200, 12, 74), w = ri(k + 230, 70, 170), h = ri(k + 260, 3, 7), x = ri(k + 290, -40, W - 30), lit = y > 58 ? 4 : y > 42 ? 3 : y > 26 ? 2 : 1;
    if (live) { live.clouds.push([x, y, w, h, lit]); continue; }
    ell('sky', x, y, w, h, mat('cloud', lit - 1)); box('sky', x + w * 0.15, y + h * 0.6, w * 0.7, 1, mat('cloud', lit));
  }

  // ---- bg3: the forest on the far side of the moat, in two depths
  const T = (b) => mat('tree', b), far = sheet('bg3'), L3 = P * par.bg3;
  for (let k = 0; k < 22; k++) { const x = ri(k + 300, 0, L3), r = ri(k + 340, 12, 24), y = 90 - ri(k + 380, 0, 14); far.fill(x - 1, y, 2, 20, T(0)); far.disc(x, y, r, Math.round(r * 0.6), T(0)); far.disc(x + ri(k + 420, -8, 8), y - Math.round(r * 0.4), Math.round(r * 0.6), Math.round(r * 0.45), T(0)); }
  for (const [y, amp, seed, m] of [[100, 6, 3, T(0)], [SHORE, 7, 5, T(1)]]) for (let x = 0; x < L3; x++) { const t = Math.round(y - amp - edge(L3, x, seed, amp) - rnd(seed * 999 + (x >> 1)) * 2); far.fill(x, t, 1, H - t, m); }
  far.done();

  // Where things stand. A thing at x on bg1 is mid-screen together with x / 1.5 + 107 on bg2 and x / 0.75 - 107 on play.
  const S = (b) => mat('stone', b), G = (b) => mat('grass', b), W5 = (b) => mat('wood', b), L1 = P * par.bg1, L2 = P * par.bg2;
  const GX = 1700, WALL = 212, BANK = 4370, SHORE2 = Math.round(GX / 1.5 + 107), BANK2 = Math.round(BANK / 1.5 + 107), DECK1 = Math.round(GX / 0.75 - 107), DECK0 = Math.round(BANK / 0.75 - 107);
  const TOWER2 = 2100, TEMPLE2 = 2640;
  // a leafy crown: a few heaped discs with a ragged rim, its right side catching the last light
  const crown = (sh, x, y, r, seed, m, lit) => {
    const D = [[0, 0, 1], [0.62, 0.2, 0.66], [-0.66, 0.22, 0.64], [0.24, -0.36, 0.7], [-0.3, -0.26, 0.62]];
    for (const [dx, dy, q] of D) { const R = r * q; sh.disc(Math.round(x + dx * r), Math.round(y + dy * r), Math.round(R), Math.round(R * 0.62), m);
      for (let k = 0; k < R * 1.6; k++) { const a = rnd(seed + k + dx * 90) * TAU; sh.fill(x + dx * r + Math.cos(a) * R, y + dy * r + Math.sin(a) * R * 0.62, 2, 2, m); } }
    if (lit) for (let k = 0; k < r * 2.2; k++) { const [dx, dy, q] = D[k % 5], a = -1.5 + rnd(seed + k + 500) * 1.7, R = r * q * (0.72 + rnd(seed + k + 700) * 0.22); sh.fill(x + dx * r + Math.cos(a) * R, y + dy * r + Math.sin(a) * R * 0.62, ri(seed + k + 900, 2, 4), 1, lit); }
  };

  // ---- bg2: the moat under the bridge, then the middle depth of the forest, the face tower and the temple
  const M = (b) => mat('moat', b), mid = sheet('bg2'), W0 = BANK2 - L2, WL = SHORE2 - W0;
  [[SHORE, 4, 0], [SHORE + 4, 6, 1], [SHORE + 10, 8, 2], [SHORE + 18, H - SHORE - 18, 3]].forEach(([y, h, b]) => mid.fill(W0, y, WL, h, M(b)));
  for (let k = 0; k < 150; k++) { const y = SHORE + 1 + ri(k + 1000, 0, 27), b = y < SHORE + 4 ? 1 : y < SHORE + 10 ? ri(k + 1100, 1, 3) : ri(k + 1100, 2, 5); mid.fill(W0 + ri(k + 1200, 0, WL - 24), y, ri(k + 1300, 5, 22), 1, M(b)); }
  const on = (pl, x) => x - START * par[pl];   // where the moving things find what is drawn at x
  if (live) live.water.push(on('bg2', W0), WL, SHORE);
  const trunk2 = (x, w, top, seed) => { for (let y = top; y < 124; y++) { const f = Math.max(0, y - 108) / 16, l = Math.round(w / 2 + f * f * 6), c = Math.round(x + Math.sin(y / 23 + seed) * 1.5); mid.fill(c - l, y, l * 2, 1, T(2)); mid.fill(c + l - 1, y, 1, 1, W5(3)); } };
  for (let k = 0; k < 13; k++) { const x = SHORE2 + 40 + k * 56 + ri(k + 3000, -12, 12); if (x > TOWER2 - 130) continue; trunk2(x, ri(k + 3050, 3, 6), 24, k); crown(mid, x, ri(k + 3100, 20, 44), ri(k + 3150, 24, 34), k * 40 + 3200, T(k % 2 ? 1 : 2), k % 2 ? 0 : T(1)); if (live && k % 2 === 0) live.crowns.push([on('bg2', x), ri(k + 3100, 20, 44), ri(k + 3150, 24, 34)]); }
  for (const [x, y, r] of [[2286, 44, 27], [2326, 58, 24], [2376, 40, 30], [2446, 62, 25], [2486, 48, 28], [2796, 52, 28], [2836, 66, 22], [2892, 44, 28], [2944, 46, 30], [2982, 60, 24], [3004, 42, 26]]) { trunk2(x, 5, y, x); crown(mid, x, y, r, x, T(2), T(1)); if (live) live.crowns.push([on('bg2', x), y, r]); }
  mid.rows(FACE_HALL, TOWER2, 124, 'hall');   // the smiling face towers, on the roofs of their long building
  mid.rows(WAY_IN, TEMPLE2, 123, 'hall');
  mid.fill(TEMPLE2 - 1, 106, 3, 5, mat('robe', 1, 70)); mid.fill(TEMPLE2 - 1, 106, 1, 5, mat('robe', 0)); mid.fill(TEMPLE2, 104, 2, 2, mat('robe', 2, 40));   // a monk sitting in the doorway
  for (let x = SHORE2; x < BANK2 + 76; x++) {   // the forest floor, bushy among the trees and mown low before the tower and the temple
    const open = Math.min(1, Math.max(0, Math.min(Math.abs(x - TOWER2) - 92, Math.max(Math.abs(x - TEMPLE2) - 150, 0)) / 30)), h = Math.round(1 + open * (9 + edge(L2, x, 7, 5)) + rnd((x >> 1) + 3500) * 2) - Math.round(Math.max(0, x - BANK2 + 20) ** 1.35 / 14);   // the last of it slopes down into the moat
    mid.fill(x, 122 - h, 1, H, G(1)); if (rnd(x + 3600) > 0.7) mid.fill(x, 122 - h, 1, 1, G(2));
  }
  // fallen blocks lying in heaps at the temple's feet and strewn about it
  for (const [g, dx, y] of [[BLOCKS_LEFT, -138, 124], [BLOCKS_RIGHT, 134, 124], [BLOCKS_FEW, -76, 128], [BLOCK_ONE, -196, 125], [BLOCK_TWO, 72, 128], [BLOCK_ONE, 206, 125], [BLOCK_TWO, -226, 126], [BLOCKS_FEW, 250, 126], [BLOCK_TWO, -40, 131], [BLOCK_ONE, 38, 132]]) mid.rows(g, TEMPLE2 + dx, y, 'hall');
  // the forest has swallowed the building under the face towers: the same trees as before the gate, only younger and closer together
  const FAR = 290, high = (dx) => { const a = Math.abs(dx); return a < 92 ? 38 : a < 200 ? 38 + 14 * Math.sin(((a - 92) / 108) * Math.PI) : 38 * (1 - (a - 200) / (FAR - 200)); };   // the height of the leaves at dx from the towers
  for (let x = -FAR; x < FAR; x++) mid.fill(TOWER2 + x, 124 - Math.max(0, high(x) - 8 + edge(L2, x + TOWER2, 3, 4)), 1, 60, T(1));
  for (let k = 0; k < 19; k++) { const dx = -216 + k * 24 + ri(k + 5000, -6, 6), r = ri(k + 5100, 15, 22), y = 124 - high(dx) + r * 0.62; crown(mid, TOWER2 + dx, Math.round(y), r, k * 50 + 5200, T(1)); }   // further back, paler
  for (let k = 0; k < 15; k++) { const dx = -238 + k * 34 + ri(k + 5010, -8, 8), r = ri(k + 5110, 15, 22), y = Math.round(124 - high(dx) * (Math.abs(dx) < 92 ? 0.86 : 1) + r * 0.62 + ri(k + 5060, -2, 5)); if (high(dx) < 16) continue; trunk2(TOWER2 + dx, ri(k + 5160, 3, 5), y, k); crown(mid, TOWER2 + dx, y, r, k * 50 + 6200, T(2), T(1)); if (live) live.crowns.push([on('bg2', TOWER2 + dx), y, r]); }
  for (let x = -FAR; x < FAR; x++) { const h = Math.max(0, Math.min(1, (FAR - Math.abs(x)) / 60) * (11 + edge(L2, x + TOWER2, 7, 5)) + rnd((x >> 1) + 5300) * 2); mid.fill(TOWER2 + x, 122 - h, 1, 60, G(1)); if (rnd(x + 5400) > 0.7) mid.fill(TOWER2 + x, 122 - h, 1, 1, G(2)); }   // the same undergrowth
  mid.done();

  // ---- bg1: the far edge of the bridge with its giants, the gate, and the near trees
  const near = sheet('bg1');
  for (const [dx, y, r] of [[-172, 78, 24], [-112, 70, 24], [112, 66, 26], [172, 74, 26]]) { near.fill(GX + dx - 1, y, 3, 50, T(2)); crown(near, GX + dx, y, r, dx * 7 + 9000, T(2), T(1)); }   // trees behind the city wall
  for (let x = GX - WALL; x < GX + WALL; x++) {   // the wall, broken down to nothing at both ends
    const u = Math.min(1, (WALL - Math.abs(x - GX)) / 46), high = Math.round(36 * Math.min(1, Math.ceil(u * 6) / 6)), top = SEAT - high, lit = x > GX ? 1 : 0;
    near.fill(x, top, 1, high, S(2)); near.fill(x, top, 1, 2, S(4 + lit)); near.fill(x, top + 3, 1, 1, S(1));
    for (let y = top + 8, r = 0; y < SEAT; y += 6, r++) { near.fill(x, y, 1, 1, S(1)); if ((x + r * 6) % 13 === 0) near.fill(x, y - 5, 1, 5, S(1)); else if (rnd(((x + r * 6) / 13 | 0) * 31 + r + 7000) > 0.72) near.fill(x, y - 5, 1, 5, S(3)); }
    if (rnd((x >> 2) + 7500) > 0.55) near.fill(x, top - ri(x + 7600, 0, 2), 1, 2, G(2));
  }
  near.rows(GATE, GX, SEAT + 1, 'stone');
  const row = [GIANT_4, GIANT_2, GIANT_1, GIANT_3, GIANT_2, GIANT_1, GIANT_4, GIANT_3], END = GX + 88, FIRST = BANK - L1 + 96;
  for (let k = 0, x = GX - 104; x > FIRST + 12; k++, x -= 38.4) near.rows(row[(k * 5 + (k >> 3)) % row.length], Math.round(x), SEAT, 'stone');
  for (let x = FIRST; x < END; x++) {   // the ledge the giants sit on; it opens in front of the arch, and ends past the gate
    const open = Math.abs(x - GX) < 15;
    near.fill(x, SEAT, 1, H - SEAT, open ? mat('pave', 3) : S(2)); if (open) { near.fill(x, SEAT, 1, 3, S(rnd(x + 7700) > 0.4 ? 5 : 4)); continue; }
    near.fill(x, SEAT, 1, 1, S(5)); near.fill(x, SEAT + 1, 1, 1, S(4)); near.fill(x, SEAT + 4, 1, 1, S(1)); if ((x + 720) % 36 === 0) near.fill(x, SEAT + 1, 1, 4, S(1));
  }
  // great old trees: a broad trunk running up out of sight, flaring into roots, with vines hanging beside it
  const giantTree = (x, w, seed) => {
    for (let y = 0; y < 134; y++) { const f = Math.max(0, y - 88) / 46, l = Math.round(w / 2 + f * f * w * 0.9 + Math.sin(y / 17 + seed) * 1.2), r = Math.round(w / 2 + f * f * w * 1.1 + Math.sin(y / 21 + seed * 2)); near.fill(x - l, y, l + r, 1, W5(1)); near.fill(x - l, y, Math.max(1, l >> 1), 1, W5(0)); near.fill(x + r - 3, y, 2, 1, W5(3)); near.fill(x + r - 1, y, 1, 1, W5(y % 9 < 6 ? 4 : 3)); }
    for (let k = 0; k < w; k++) { const y = ri(seed + k + 40, 4, 100); near.fill(x + ri(seed + k + 80, -w / 3, w / 3), y, 1, ri(seed + k + 120, 5, 20), W5(k % 3 ? 0 : 2)); }
    for (const q of [-0.6, 0.1, 0.7]) for (let y = 98; y < 134; y++) near.fill(x + q * w * (0.5 + ((y - 98) / 36) ** 2 * 1.1), y, 1, 1, W5(q > 0.5 ? 2 : 0));   // folds between the roots
    for (let k = 0; k < 3; k++) { const vx = x + (k - 1) * w * 1.2 + ri(seed + k + 160, -4, 4), len = ri(seed + k + 170, 34, 66); if (live) { live.vines.push([on('bg1', vx), len, k]); continue; } for (let y = 8; y < len; y++) { near.fill(vx + Math.sin(y / 9 + k), y, 1, 1, G(1)); if (y % 5 === 0) near.fill(vx + (y % 2 ? 1 : -1), y, 1, 2, G(2)); } }
  };
  const canopy = (x0, x1, deep) => { for (let x = x0; x < x1; x++) { const f = Math.min(1, (x - x0) / 60, (x1 - x) / 60), h = Math.round(f * (deep + edge(L1, x, 4, 8) + rnd((x >> 1) + 8000) * 3)); near.fill(x, 0, 1, h, T(3)); if (rnd(x + 8100) > 0.6 && h > 6) near.fill(x, h - ri(x + 8200, 1, 5), 2, 1, T(2)); } };
  for (const [x, w] of [[2010, 13], [2150, 20], [2330, 12], [2440, 17], [2590, 13], [2730, 21], [3390, 15], [4180, 13], [4300, 19], [4400, 14]]) giantTree(x, w, x);
  canopy(1930, 2820, 20); canopy(3310, 3470, 15); canopy(4110, 4500, 19);
  for (let x = END; x < FIRST + L1; x++) {   // undergrowth: tall among the trees, thick where the moat begins, short grass in the clearings
    const f = Math.max(Math.min(1, (x - END) / 120, (2800 - x) / 90), Math.min(1, (x - 3300) / 60, (3480 - x) / 60), Math.min(1, (x - 4110) / 90), 0.9 * Math.min(1, (x - 2790) / 40, (3260 - x) / 120)), wild = Math.max(0, f), bank = Math.max(0, 1 - Math.abs(x - BANK) / (x > BANK ? 95 : 118));
    const h = Math.round(4 * Math.min(1, (FIRST + L1 - x) / 12) + (x > BANK + 60 ? 0 : wild) * (5 + edge(L1, x, 9, 5)) + Math.sin(Math.min(1, bank * 1.7) * Math.PI / 2) * 23 + rnd((x >> 1) + 8300) * 3); near.fill(x, SEAT + 2 - h, 1, H, G(bank > 0.02 ? 0 : 1));
    if (rnd(x + 8400) > 0.62) near.fill(x, SEAT + 2 - h - ri(x + 8500, 0, 2), 1, 3, G(2)); if (rnd(x + 8600) > 0.86) near.fill(x, SEAT + 2 - ri(x + 8700, 0, h), 1, 3, G(2));
  }
  for (const [g, x] of [[BLOCK_TWO, 3560], [BLOCKS_FEW, 3640], [BLOCK_ONE, 3905], [BLOCK_TWO, 3990], [BLOCKS_FEW, 4062]]) { near.rows(g, x, 134, 'near'); for (let q = -24; q < 24; q++) if (rnd(q + x) > 0.4) near.fill(x + q, 134 - ri(q + x + 60, 2, 6), 1, 7, G(1)); }   // blocks half sunk in the grass
  if (live) {   // small fires by the arch and at the temple's door; where leaves fall and fireflies drift
    live.flames.push(['bg1', on('bg1', GX - 24), SEAT, 2], ['bg1', on('bg1', GX + 21), SEAT, 2], ['bg2', on('bg2', TEMPLE2 - 9), 111, 1], ['bg2', on('bg2', TEMPLE2 + 9), 111, 1]);
    live.flames.push(['bg2', on('bg2', TEMPLE2 - 35), 123, 1], ['bg2', on('bg2', TEMPLE2 + 34), 123, 1]);
    Object.assign(live.folk, { gate: on('bg1', GX), boat: on('bg2', 900), buffalo: on('bg2', W0 + 160), towers: on('bg2', TOWER2), temple: on('bg2', TEMPLE2), women: on('bg1', 2960),
      deer: [[on('bg1', 2236), false, 0], [on('bg1', 2276), true, 1], [on('bg1', 2660), true, 2]], swing: on('bg1', 2390), roots: [[on('bg1', 2496), false], [on('bg1', 2514), true], [on('bg1', 3432), true]] });
    live.woods.push([on('bg1', 1930), 880, 16], [on('bg1', 3310), 170, 4], [on('bg1', 4110), 330, 8]);
  }
  near.done();

  // ---- play: the bridge with the moat running through its narrow stepped arches; an earth path through the forest; old paving at the temple
  const V = (b) => mat('pave', b), E = (b) => mat('earth', b), deck = sheet('play'), SPAN = 32, PAVED = 4420;
  for (let x = 0, k = 0; x < P; k++) { const w = Math.min(P - x, ri(k + 2000, 20, 40)); deck.fill(x, FLOOR, w, 15, V(2)); deck.fill(x, FLOOR, w, 4, V(rnd(k + 2100) > 0.75 ? 3 : 2)); deck.fill(x, FLOOR, w, 1, V(4)); deck.fill(x + w - 1, FLOOR + 1, 1, 3, V(0)); x += w; }
  deck.fill(0, FLOOR + 4, P, 1, V(0)); deck.fill(0, FLOOR + 5, P, 1, V(3));
  for (let x = 0; x < P; x += SPAN) {
    deck.fill(x + 1, FLOOR + 6, 1, 9, V(3)); for (const y of [9, 12]) deck.fill(x, FLOOR + y, SPAN, 1, V(1));
    for (let r = 0; r < 8; r++) { const hw = Math.min(9, 3 + (r >> 1) * 2); deck.fill(x + 17 - hw, FLOOR + 7 + r, hw * 2, 1, r < 3 ? V(0) : M(r < 5 ? 1 : 2)); }
    deck.fill(x + ri(x + 2300, 9, 16), FLOOR + 11, 8, 1, M(4)); deck.fill(x + ri(x + 2400, 9, 18), FLOOR + 13, 7, 1, M(3)); deck.fill(x + 26, FLOOR + 13, 1, 2, V(4));
  }
  const D1 = Math.ceil(DECK1 / SPAN) * SPAN, D0 = Math.floor(DECK0 / SPAN) * SPAN;
  for (let x = D1; x < D0; x++) {
    const stoneway = x > PAVED - ri((x >> 3) + 2600, 0, 60); deck.fill(x, FLOOR + (stoneway ? 4 : 0), 1, 15, E(2));
    if (!stoneway) { deck.fill(x, FLOOR, 1, 1, E(rnd((x >> 2) + 2700) > 0.2 ? 4 : 3)); deck.fill(x, FLOOR + 1, 1, ri((x >> 1) + 2750, 1, 2), E(3)); }
    deck.fill(x, FLOOR + 7 + Math.round(edge(P, x, 2, 2)), 1, 15, E(1)); if (rnd(x + 2800) > 0.94) deck.fill(x, FLOOR + ri(x + 2850, 5, 12), ri(x + 2900, 2, 5), 2, E(rnd(x + 2950) > 0.5 ? 3 : 0));
    if (rnd((x >> 4) + 2970) > 0.55 && rnd(x + 2980) > 0.5) deck.fill(x, FLOOR - ri(x + 2990, 0, 2), 1, 2, G(2));
  }
  deck.done();
  const colors = [...new Set(Object.values(ramps).flat())];
  return { version: 1, size: [W, H], scene: [W + P, H], start: [0, 1], seed: 47, tones: 'local', source: { kind: 'brief' }, palette: { colors, ramps }, planes, shapes,
    light: { key: { azimuth: 60, elevation: 20, behind: true, color: 0xffd0a0, intensity: 0.9 }, fill: { near: 0.5, far: 0.6 }, haze: { color: 0x6a4e84, from: 0.02, to: 0.1 }, lamps: [], mirrors: [] }, motion: [], regions: [] };
}
