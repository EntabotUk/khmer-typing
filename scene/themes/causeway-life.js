// What moves on the Lesson 4 walk at dusk: drifting clouds and stars, bats, light on the moat, mist, wind in the tree tops,
// hanging vines, falling leaves, fireflies, the small fires at the gate and the temple, and the people and animals: monks and
// basket carriers on the path, a fisherman, a buffalo, an elephant at the gate, monkeys, deer, egrets, and dancers at the Bayon.
// Everything is drawn per frame on the depth of a background plane, so it sits behind the letters and the enemies.
import { liveStyle } from '../engine/pixelcore.js';
import * as A from './causeway-folk.js';

const CLOUD = [0x2a2450, 0x40346c, 0x6e4e80, 0xa86c86, 0xd89084], STAR = [0x8a86b8, 0xf4ecff], BAT = 0x1c1628, VINE = [0x222c2a, 0x34402e];
const WATER = [0x54406e, 0x8e6284, 0xd8967e, 0xf4c48e], WIND = 0x4c4270, LEAF = [0x86664f, 0x54403f], FLAME = [0xe07820, 0xf6c890, 0xfff0b8], BOWL = 0x4a3b50, SMOKE = 0x6e5762, FLY = [0x8a9a3c, 0xe8f078];
// the colours of the figures in causeway-folk.js: letters, then the shades of the large animals
const INK = { k: 0x16121e, s: 0xa8683c, S: 0x774c3e, r: 0xe07820, R: 0x8a3c18, g: 0xd8967e, G: 0xf6c890, w: 0xd8d0e8, W: 0x8a86b8, b: 0x4c4270, B: 0x40346c, m: 0xa86c86, n: 0x86664f, N: 0x54403f };
const HIDE = [0x1c1628, 0x4a3b50, 0x6e5762, 0xa27e74, 0xe4a284, 0xf6c890, 0x8a3c18], WOODEN = [0x1c1628, 0x342834, 0x4a3b50, 0x6e5762, 0xa27e74], FAWN = [0x16121e, 0x54403f, 0x774c3e, 0x86664f, 0xa27e74, 0xe6b684];
const figure = (rows, shades = HIDE) => { const w = Math.max(...rows.map((r) => r.length)), runs = []; rows.forEach((row, y) => { for (const m of row.matchAll(/([^ ])\1*/g)) runs.push([m.index, y, m[0].length, INK[m[1]] ?? shades[+m[1] - 1]]); }); return { w, h: rows.length, runs }; };
const F = Object.fromEntries(Object.entries(A).map(([n, rows]) => [n, figure(rows, n.startsWith('DEER') ? FAWN : n === 'BOAT' ? WOODEN : HIDE)]));
const rnd = (n) => { n = Math.imul((n + 77) ^ (n >>> 15), 0x45d9f3b); n = Math.imul(n ^ (n >>> 13), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mod = (a, b) => ((a % b) + b) % b;

/** @param {{ clouds: any[], vines: any[], crowns: any[], flames: any[], water: number[], woods: any[], folk: any }} live what the plan left for this @param {any} stack @param {number} P loop @param {number} W */
export function createCausewayLife(live, stack, P, W) {
  const zOf = (name) => stack.layers.find((l) => l.name === name).z;
  const at = (z, par) => ({ par, z, loop: P * par, S: liveStyle({ z, occ: 0, emis: 0, emisGI: 0, outline: null, shade: 'flat' }) });
  const near = at(zOf('bg1') - 0.006, 0.75), mid = at(zOf('bg2') - 0.006, 0.5), far = at(zOf('bg3') - 0.006, 0.25), high = at(1, 0), clear = at(zOf('bg2') - 0.014, 0.5);   // clear: in front of the mist
  let b = null, cam = 0;
  const plane = (L, emis = 0) => { L.S.emis = emis; b.style(L.S); };
  const sx = (L, x, margin = 40) => mod(x - cam * L.par + margin, L.loop) - margin;   // plane px to screen px, wrapped
  const rect = (x, y, w, h, c) => b.rect(Math.round(cam + x), Math.round(y), w, h, c);

  function sky(t) {
    plane(high);
    for (let k = 0; k < 16; k++) { const s = Math.sin(t * (0.8 + rnd(k) * 1.4) + k * 2); if (s > -0.2) rect(rnd(k + 40) * W, 3 + rnd(k + 80) * 42, 1, 1, STAR[s > 0.6 ? 1 : 0]); }
    live.clouds.forEach(([x0, y, w, h, lit], i) => {
      const x = mod(x0 + t * (1 + (i % 4) * 0.6) + 190, W + 380) - 190, rows = Math.round(h);
      for (let r = 0; r < rows; r++) { const v = ((r + 0.5) / rows) * 2 - 1, half = (w / 2) * Math.sqrt(1 - v * v); rect(x + w / 2 - half, y + r, Math.round(half * 2), 1, CLOUD[lit - 1]); }
      rect(x + w * 0.15, y + h * 0.6, Math.round(w * 0.7), 1, CLOUD[lit]);
    });
  }
  // bats: a scattered stream crosses every 16 s, quick wings, never quite in line
  function bats(t) {
    const T = 16, n = Math.floor((t + 12) / T), u = t + 12 - n * T; if (u > 14) return;
    plane(far);
    for (let k = 0; k < 11; k++) {
      const x = -90 + u * 62 - rnd(k + n * 20) * 130 + Math.sin(u * 2.3 + k) * 5, y = 26 + rnd(k + n * 20 + 9) * 30 + Math.sin(u * 3.1 + k * 1.7) * 4, up = Math.sin(t * 17 + k * 2) > 0;
      rect(x - 1, y, 2, 2, BAT); rect(x - 4, y + (up ? -1 : 0), 3, 1, BAT); rect(x + 1, y + (up ? -1 : 0), 3, 1, BAT); rect(x - 5, y + (up ? -2 : 1), 1, 1, BAT); rect(x + 4, y + (up ? -2 : 1), 1, 1, BAT);
    }
  }
  // the moat: strokes of evening light that slide, stretch and go out, and now and then the ring of a fish
  function water(t) {
    const [x0, w, y0] = live.water; plane(mid);
    for (let k = 0; k < w / 7; k++) {
      const a = Math.sin(t * (0.7 + rnd(k + 500) * 0.9) + k * 2.1); if (a < 0.1) continue;
      const row = rnd(k + 540), x = sx(mid, x0 + 8 + rnd(k + 580) * (w - 40) + Math.sin(t * 0.4 + k) * 5); if (x > W) continue;
      rect(x, y0 + 2 + row * 24, 2 + Math.round(a * (3 + row * 9)), 1, WATER[Math.min(3, Math.floor(row * 2.6 + (a > 0.8 ? 1 : 0)))]);
    }
    for (let k = 0; k < 4; k++) { const T = 7 + k * 1.7, n = Math.floor(t / T + k * 0.3), u = (t / T + k * 0.3 - n) * T; if (u > 2.2) continue; const x = sx(mid, x0 + 30 + rnd(n * 9 + k) * (w - 80)), y = y0 + 9 + rnd(n * 9 + k + 4) * 9, r = 1 + u * 5; if (x > W) continue; rect(x - r, y, Math.ceil(r * 0.6), 1, WATER[2]); rect(x + r * 0.5, y, Math.ceil(r * 0.6), 1, WATER[2]); rect(x - r * 0.5, y - 1, Math.ceil(r), 1, WATER[1]); rect(x - r * 0.5, y + 1, Math.ceil(r), 1, WATER[3]); }
  }
  // gusts of wind cross the tree tops, turning the leaves so that they catch a little light
  function wind(t) {
    plane(mid);
    for (const [cx, cy, r] of live.crowns) {
      const x = sx(mid, cx, 60); if (x > W + 60) continue;
      for (let k = 0; k < 16; k++) { const a = rnd(cx + k * 7) * 6.283, q = Math.sqrt(rnd(cx + k * 7 + 3)) * 0.8, dx = Math.cos(a) * q * r, dy = Math.sin(a) * q * r * 0.55, g = Math.sin((cx + dx) / 34 - t * 1.6) + 0.35 * Math.sin(t * 5 + k * 2); if (g > 0.75) rect(x + dx + g, cy + dy, g > 1.05 ? 4 : 2, 1, WIND); }
    }
  }
  function vines(t) {
    plane(near);
    for (const [vx, len, k] of live.vines) {
      const x = sx(near, vx); if (x > W + 20) continue; const gust = Math.sin(t * 0.9 + vx / 60) * 0.7 + Math.sin(t * 2.1 + vx) * 0.3;
      for (let y = 8; y < len; y += 2) { const u = y / len, px = x + Math.sin(y / 9 + k) + gust * u * u * 5; rect(px, y, 1, 2, VINE[0]); if (y % 6 === 2) rect(px + (y % 4 ? 1 : -1), y, 1, 2, VINE[1]); }
    }
  }
  // leaves let go under the big trees and rock slowly down
  function leaves(t) {
    plane(near);
    live.woods.forEach(([x0, w, n], i) => { for (let k = 0; k < n; k++) { const T = 9 + rnd(k + i * 40 + 700) * 7, c = t / T + rnd(k + i * 40 + 740), m = Math.floor(c), u = c - m, x = sx(near, x0 + rnd(k * 31 + m * 7 + i * 90) * w - u * 26 + Math.sin(u * 22 + k) * 6), y = 22 + u * 106; if (x < W) rect(x, y, Math.sin(u * 22 + k) > 0 ? 2 : 1, 1, LEAF[k % 2]); } });
  }
  function fireflies(t) {
    live.woods.forEach(([x0, w, n], i) => { for (let k = 0; k < n * 1.4; k++) {
      const x = sx(near, x0 + rnd(k + i * 50 + 400) * w + Math.sin(t * 0.5 + k) * 9 + Math.sin(t * 1.3 + k * 3) * 3), y = 122 - rnd(k + i * 50 + 440) * 26 + Math.sin(t * 0.8 + k * 2) * 4, g = Math.sin(t * 1.5 + k * 2.4);
      if (g < 0 || x > W) continue;
      plane(near, g > 0.5 ? 150 : 60); rect(x, y, 1, 1, FLY[g > 0.5 ? 1 : 0]); if (g > 0.85) rect(x + 1, y, 1, 1, FLY[1]);
    } });
  }
  // small fires in stone bowls: [plane, x, foot line, size]; larger ones let go of sparks
  function fires(t) {
    live.flames.forEach(([pl, lx, y, size], i) => {
      const L = pl === 'bg1' ? near : mid, x = sx(L, lx); if (x > W + 20) return;
      const f = Math.sin(t * 9 + i * 2) + Math.sin(t * 14.3 + i * 5), lean = f > 1.1 ? 1 : f < -1.2 ? -1 : 0, tall = 2 + size * 2 + (f > -0.4 ? 1 : 0), w = 1 + size;
      plane(L); rect(x - 1, y - 2, w + 2, 2, BOWL);
      plane(L, 170); rect(x, y - 2 - Math.ceil(tall / 2), w, Math.ceil(tall / 2), FLAME[0]); rect(x + lean + (w > 2 ? 1 : 0), y - 2 - tall, Math.max(1, w - 2), tall, FLAME[1]); rect(x + (w >> 1), y - 4, 1, 2, FLAME[2]);
      if (size > 1) for (let k = 0; k < 4; k++) { const u = mod(t * 0.5 + k / 4 + i * 0.3, 1); if (u < 0.8) rect(x + 1 + Math.sin(u * 8 + k * 2 + i) * 4 * u, y - 7 - u * 22, 1, 1, FLAME[u > 0.4 ? 0 : 1]); }
      else { plane(L); for (let k = 0; k < 14; k++) { const u = mod(k / 14 + t * 0.09, 1); if (k % 4 !== 3) rect(x + Math.sin(u * 9 - t * 0.8 + i) * u * 5, y - 7 - u * 30, u > 0.55 ? 2 : 1, 1, SMOKE); } }
    });
  }
  // a figure with its middle at screen x, standing on foot; flip: facing left
  const show = (f, x, foot, flip) => { const x0 = Math.round(x - f.w / 2), y0 = Math.round(foot) - f.h; for (const [dx, dy, n, col] of f.runs) rect(x0 + (flip ? f.w - dx - n : dx), y0 + dy, n, 1, col); };
  const seen = (L, x) => { const s = sx(L, x, 80); return s < W + 60 ? s : null; };
  const grass = (x, y, w, seed) => { for (let k = 0; k < w; k += 2) { const h = 2 + Math.floor(rnd(seed + k) * 5); rect(x - w / 2 + k, y - h, 1, h + 1, VINE[k % 4 ? 0 : 1]); } };

  function onTheMoat(t) {   // a fisherman in his boat with a lamp, a buffalo cooling off with an egret on its back
    const { boat, buffalo } = live.folk; let x = seen(mid, boat + Math.sin(t * 0.13) * 22);
    if (x !== null) {
      const y = 120 + Math.round(Math.sin(t * 1.1) * 0.8); plane(clear, 26); show(F.FISHER, x - 9, y - 3); show(F.BOAT, x, y); rect(x + 14, y - 14, 1, 11, INK.N); rect(x + 14, y - 14, 4, 1, INK.N);
      for (let k = 0; k < 13; k++) rect(x - 4 - k, y - 8 - Math.sin((k / 13) * 2.2) * 6, 1, 1, INK.n); for (let k = 0; k < 6; k++) rect(x - 17, y - 12 + k * 2, 1, 1, INK.W);
      plane(clear, 150); rect(x + 16, y - 13, 3, 4, FLAME[1]); rect(x + 17, y - 12, 1, 2, FLAME[2]); plane(clear, 50); for (let k = 0; k < 4; k++) rect(x + 14 + Math.sin(t * 2 + k * 2) * 2, y + 2 + k * 2, 5 - k, 1, WATER[2]);
    }
    x = seen(mid, buffalo);
    if (x !== null) { const low = Math.sin(t * 0.4) > 0.3; plane(clear, 26); show(low ? F.BUFFALO_1 : F.BUFFALO_0, x, 121); show(F.EGRET_STAND, x - 6, 107, Math.sin(t * 0.23) > 0); for (let k = 0; k < 5; k++) rect(x - 19 + k * 8 + Math.sin(t * 1.4 + k) * 2, 121 + (k % 2), 6, 1, WATER[k % 2 + 1]); show(F.EGRET_STAND, x + 42, 124, false); show(F.EGRET_STAND, x + 60, 122, true); }
  }
  function atTheGate(t) {   // an elephant with its rider waits beside the gate; monkeys on the wall and on a giant's head
    const { gate } = live.folk; let x = seen(near, gate + 158); plane(near, 24);
    if (x !== null) { const s = [0, 0, 1, 0, 0, 3, 3, 0, 2, 2, 2, 0][Math.floor(t * 2.4) % 12]; show(F.RIDER, x + 8, 101 + (s === 2 ? 1 : 0)); show(F[`ELEPHANT_${s}`], x, 133); grass(x, 134, 54, 90); }
    for (const [dx, y, flip, k] of [[-152, 95, false, 0], [-131, 95, true, 1], [-258, 90, false, 2]]) monkey(t, near, gate + dx, y, flip, k);
  }
  function monkey(t, L, lx, y, flip, k) {   // it looks about, scratches, and now and then hops on the spot
    const x = seen(L, lx); if (x === null) return; const u = mod(t * 0.31 + k * 0.37, 1), hop = u > 0.9 ? Math.sin((u - 0.9) * 31.4) * 5 : 0, d = flip ? 1 : -1;
    show(Math.sin(t * 1.7 + k * 2) > 0.3 ? F.MONKEY_1 : F.MONKEY_0, x, y - hop, flip); for (let q = 0; q < 9; q++) rect(x + d * (6 + Math.sin(q * 0.5) * 3), y - 1 - hop + (y < 110 ? q : -q), 1, 1, INK.n);
  }
  function inTheForest(t) {   // deer in the grass, a monkey swinging on a vine, a family of monkeys among the roots
    plane(near, 24);
    for (const [lx, flip, k] of live.folk.deer) { const x = seen(near, lx); if (x === null) continue; show(Math.sin(t * 0.35 + k * 2.2) > -0.2 ? F.DEER_1 : F.DEER_0, x, 132, flip); grass(x, 134, 36, k * 50 + 9); }
    const s = seen(near, live.folk.swing); if (s !== null) { const a = Math.sin(t * 1.5) * 0.42; for (let k = 0; k < 58; k += 2) rect(s + Math.sin(a) * k * (0.4 + k / 96), 12 + Math.cos(a) * k, 1, 2, VINE[k % 6 ? 0 : 1]); show(F.SWINGER, s + Math.sin(a) * 58 + 1, 12 + Math.cos(a) * 58 + 14, a < 0); }
    live.folk.roots.forEach(([lx, flip], k) => monkey(t, near, lx, 131, flip, k + 3));
  }
  function egrets(t) {   // white birds wheel round the face towers, passing behind them and in front again
    const x0 = sx(mid, live.folk.towers, 200); if (x0 > W + 200) return;
    for (let k = 0; k < 7; k++) { const a = t * 0.42 + k * 0.33 + rnd(k + 60) * 0.2, back = Math.sin(a) < 0; plane(back ? far : mid, 34); show(Math.sin(t * 7 + k * 1.9) > 0 ? F.EGRET_0 : F.EGRET_1, x0 + Math.cos(a) * (112 + k * 4), 50 + Math.sin(a) * 13 + Math.sin(t + k) * 3 - k * 2, !back); }
  }
  function onThePath(t) {   // monks in a line, the first under a parasol; women carrying baskets the other way
    plane(near, 24); const { gate, women } = live.folk;
    for (const [from, n] of [[gate - 250, 3], [gate - 250 + near.loop / 2, 2]]) for (let k = 0; k < n; k++) { const x = seen(near, from - k * 17 + t * 7); if (x === null) continue; const step = Math.sin(t * 4.2 + k * 1.4), up = Math.abs(step) < 0.5 ? 1 : 0; if (!k) show(F.PARASOL, x + 1, 132 - 13 - up); show(up ? F.MONK_1 : F.MONK_0, x, 132 - up); }
    for (let k = 0; k < 2; k++) { const x = seen(near, women + k * 20 - t * 6); if (x === null) continue; const up = Math.abs(Math.sin(t * 4.6 + k * 1.7)) < 0.5 ? 1 : 0; show(up ? F.LADY_1 : F.LADY_0, x, 132 - up, true); }
  }
  function atTheBayon(t) {   // three dancers before the steps, drummers, people at prayer, and two children with a kite and their dog
    const { temple } = live.folk, x = sx(mid, temple, 260); if (x > W + 260) return;
    plane(clear, 28); const beat = Math.floor(t * 1.3);
    for (let k = 0; k < 3; k++) { const p = [0, 2, 1, 2][beat % 4]; show(F[`DANCER_${p}`], x - 21 + k * 21, 123 - (t * 1.3 % 1 < 0.2 ? 1 : 0), beat % 8 > 3); }
    [-46, -58].forEach((dx, k) => show(Math.sin(t * 8.2 + k * 2.4) > 0 ? F.DRUMMER_0 : F.DRUMMER_1, x + dx, 123)); [44, 55, 66].forEach((dx, k) => show(Math.sin(t * 0.7 - k * 0.5) > 0.2 ? F.PRAYER_1 : F.PRAYER_0, x + dx, 123, true));
    // the kite flyer leans back and steps about, the friend jumps for joy, the dog runs rings round them
    const leg = Math.floor(t * 3) % 2, cx = x + 126 + Math.sin(t * 0.6) * 5, d = 1, kx = cx + 44 + Math.sin(t * 0.7) * 12, ky = 34 + Math.sin(t * 1.9) * 4, jump = Math.max(0, Math.sin(t * 5)) * (Math.sin(t * 0.8) > -0.3 ? 4 : 0), a = t * 0.9, left = Math.sin(a) > 0;
    show(F[`CHILD_${leg}`], cx, 122, false); show(F[jump > 1 ? 'CHILD_3' : 'CHILD_2'], x + 152, 123 - jump, true); show(F[`DOG_${Math.floor(t * 8) % 2}`], x + 140 + Math.cos(a) * 42, 125, left);
    for (let k = 1; k < 24; k++) { const q = k / 24; rect(cx + d * 3 + (kx - cx - d * 3) * q, 114 + (ky + 4 - 114) * q + Math.sin(q * 3.14) * 7, 1, 1, INK.W); } show(F.KITE, kx, ky + 5); for (let k = 0; k < 9; k++) rect(kx + Math.sin(t * 5 - k * 0.7) * k * 0.35, ky + 5 + k, 1, 1, k % 3 ? INK.r : INK.G);
  }
  function mist(r, t) {   // low mist over the water and the forest floor; its spacing and its grain (39 x 32) divide the plane's loop
    const fx = r.fx, n = 6, gap = mid.loop / n;
    fx.style({ blend: 'alpha', lit: false, gain: 1, z: mid.z - 0.004, air: true });
    fx.veilStyle({ levels: 3, cell: [39, 9], wrap: 32, grain: 0.55, edge: 0.8, dither: 0.2, parallax: mid.par });
    for (let k = 0; k < n; k++) { const x = sx(mid, k * gap + 120, 200); if (x < W + 200) fx.veil(Math.round(cam + x), 117, 180, 10, 0x6a5a88, 0.3, t * 3, 0); }
  }
  return { draw(r, t) { b = r.batch; cam = Math.round(r.camera.x); sky(t); bats(t); water(t); wind(t); onTheMoat(t); egrets(t); fires(t); atTheBayon(t); vines(t); atTheGate(t); inTheForest(t); onThePath(t); leaves(t); fireflies(t); mist(r, t); } };
}
