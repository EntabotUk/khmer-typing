// What moves in the Lesson 1 jungle: swaying vines, drifting mist, falling leaves, motes in the light, glints on the
// streams, butterflies, a flock of birds now and then, and monkeys swinging on vines. Everything is drawn per frame
// on the depth of a background plane, in that plane's own flat tones, so it sits behind the letters and the enemies.
import { liveStyle } from '../engine/pixelcore.js';

const TAU = Math.PI * 2;
const DARK = 0x10221a, BIRD = 0x3f6248, GLINT = 0xe2e8ae, GLINT2 = 0xa8bc7c;
const LEAVES = [0x708e3e, 0x9eb27a, 0x5f8250, 0x34501e], WING = [0xe2e8ae, 0xf2f6c4];
const rnd = (n) => { n = Math.imul((n + 77) ^ (n >>> 15), 0x45d9f3b); n = Math.imul(n ^ (n >>> 13), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mod = (a, b) => ((a % b) + b) % b;

// the monkeys: [bg1 x, y of the hand on the vine, phase]
const MONKEYS = [[1290, 38, 0], [3000, 37, 2.1], [4010, 38, 4.0]];
// a macaque hanging by one arm, facing left: three poses (legs and free arm), worked out once from simple shapes.
// Each pose is a list of runs [x, y, width, colour] measured from the hand on the vine.
const FACE = 0x9eb27a, FUR = 0x25422a;
const POSES = [0, 1, 2].map((q) => {
  const inE = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const cap = (x, y, ax, ay, bx, by, r) => { const dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return (x - ax - dx * u) ** 2 + (y - ay - dy * u) ** 2 <= r * r; };
  const hand = [[-9, 21], [-10, 17], [-7, 6]][q], k1 = [[-5, 26], [-6, 25], [-5, 27]][q], f1 = [[-3, 31], [-7, 30], [-2, 32]][q], k2 = [[6, 27], [5, 28], [7, 26]][q], f2 = [[3, 32], [1, 32], [6, 31]][q];
  const col = (x, y) => {
    if (inE(x, y, -7, 10.5, 0.8, 0.8) || inE(x, y, -4, 10.5, 0.8, 0.8)) return DARK;                        // eyes
    if (inE(x, y, -5.6, 12.6, 2.9, 2.2) || inE(x, y, -5.6, 10.3, 3, 1.5)) return FACE;                      // muzzle, face
    if (inE(x, y, 1.1, 9.5, 1, 1.3)) return FACE;                                                           // inside the ear
    if (inE(x, y, -4, 10, 5, 4.9) || inE(x, y, 1.2, 9.5, 2.2, 2.4) || inE(x, y, -8.8, 8.6, 1.5, 1.8)) return DARK;
    if (inE(x, y, -1.6, 20, 2.2, 4)) return FUR;                                                            // paler belly
    if (inE(x, y, 1, 19.5, 5, 6.6) || cap(x, y, 0, 0, 3, 7, 1.4) || cap(x, y, 3, 7, 2, 15, 1.7)) return DARK;
    if (cap(x, y, -1, 16, -6, 19, 1.4) || cap(x, y, -6, 19, ...hand, 1.3)) return DARK;
    if (cap(x, y, -1, 24, ...k1, 1.9) || cap(x, y, ...k1, ...f1, 1.4) || cap(x, y, 3, 24, ...k2, 2) || cap(x, y, ...k2, ...f2, 1.4)) return DARK;
    return -1;
  };
  const runs = [];
  for (let y = -2; y < 35; y++) for (let x = -14; x < 12;) { const c = col(x, y); let e = x + 1; while (e < 12 && col(e, y) === c) e++; if (c >= 0) runs.push([x, y, e - x, c]); x = e; }
  return runs;
});

/** @param {{ vines: number[][], streams: number[][] }} live what the plan left for this @param {any} stack @param {number} P loop @param {number} W @param {number} H */
export function createForestLife(live, stack, P, W, H) {
  const zOf = (name) => stack.layers.find((l) => l.name === name).z;
  const at = (name, par, dz) => ({ par, loop: P * par, S: liveStyle({ z: zOf(name) - dz, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' }) });
  const near = at('bg1', 0.75, 0.006), mid = at('bg2', 0.5, 0.006), far = at('bg3', 0.25, 0.006);
  const TILE = 768;   // leaves and motes repeat over this: every plane's loop is a whole number of them, so the wrap cannot be seen
  let b = null, cam = 0;
  const plane = (L, emis = 0) => { L.S.emis = emis; b.style(L.S); };
  // plane px → world px, wrapped so a thing leaving one end of the loop comes back at the other
  const sx = (L, x, margin = 40) => mod(x - cam * L.par + margin, L.loop) - margin;
  const rect = (x, y, w, h, c) => b.rect(Math.round(cam + x), Math.round(y), w, h, c);

  function vines(t) {
    plane(near);
    const gust = 0.6 + 0.4 * Math.sin(t * 0.37);
    for (const [vx, len, seed] of live.vines) {
      const x = sx(near, vx); if (x > W + 20) continue;
      for (let y = 0; y < len; y += 5) {
        const k = y / 70, sway = Math.sin(t * 1.3 + seed - k * 1.1) * 6 * k * k * gust + Math.sin(t * 0.5 + seed) * 2 * k;
        const dx = x + Math.round(Math.sin(y * 0.06 + seed) * 2) + sway;
        rect(dx, y, 1, 6, DARK);
        if (rnd(seed + y) < 0.55) rect(dx + (rnd(seed + y * 3) < 0.5 ? -2 : 1), y + 2 + (Math.sin(t * 2.2 + y + seed) > 0.6 ? 1 : 0), 2, 2, DARK);
      }
    }
  }
  // mist: soft see-through banks lying between the trees, each sliding slowly
  function mist(fx, t) {
    for (const L of [far, mid]) {
      fx.style({ blend: 'alpha', lit: false, gain: 1, z: L.S.z, air: true });
      fx.veilStyle({ levels: 3, cell: [48, 9], wrap: 32, grain: 0.55, edge: 0.8, dither: 0.2, parallax: L.par });
      const n = L === far ? 4 : 5;
      for (let k = 0; k < n; k++) {
        const s = k + (L === far ? 0 : 20), rx = 90 + rnd(s + 40) * 60, y = (L === far ? 106 : 112) + rnd(s + 60) * 5;
        const x = sx(L, (k * L.loop) / n + rnd(s + 50) * 60 + t * (4 + rnd(s + 70) * 4), 320) + rx; if (x - rx > W) continue;
        fx.veil(Math.round(cam + x), y, rx, 15, 0xb6c680, L === far ? 0.55 : 0.42, t * 3, 0);
      }
    }
  }
  function water(t) {
    for (const [a, c] of live.streams) {
      for (let k = 0; k < 14; k++) {
        const s = a + c + k, cycle = t * (0.35 + rnd(s) * 0.3) + rnd(s + 9), n = Math.floor(cycle), u = cycle - n;
        const w = Math.round(Math.sin(u * Math.PI) * (5 + rnd(s + 3) * 12)); if (w < 1) continue;
        const x = sx(near, a + 24 + rnd(s * 31 + n * 7) * (c - a - 60) + u * 7); if (x > W) continue;
        plane(near, 40); rect(x - w / 2, 126 + Math.floor(rnd(s * 17 + n) * 8), w, 1, k % 3 ? GLINT : GLINT2);
      }
    }
  }
  function leaves(t) {
    for (let k = 0; k < 16; k++) {
      const L = k % 3 ? near : mid, T = 9 + rnd(k + 100) * 6, c = t / T + rnd(k + 120), n = Math.floor(c), u = c - n, seed = k * 97 + n * 13;
      const x = mod(rnd(seed) * TILE - cam * L.par, TILE) - 30 - u * 34 + Math.sin(u * 17 + k) * 9, y = 14 + u * 120;
      plane(L, 12);
      const flat = Math.sin(u * 34 + k * 2) > 0; rect(x, y, flat ? 3 : 2, flat ? 1 : 2, LEAVES[k % 4]);
    }
  }
  function motes(t) {
    plane(mid, 90);
    for (let k = 0; k < 18; k++) {
      const x = mod(rnd(k + 200) * TILE - cam * 0.5 + Math.sin(t * 0.4 + k) * 14, TILE), y = 48 + rnd(k + 220) * 64 + Math.sin(t * 0.6 + k * 2) * 6;
      if (Math.sin(t * 1.1 + k * 1.9) > -0.2) rect(x, y, 1, 1, 0xf2f6c4);
    }
  }
  // birds: a loose flock crosses behind the trees, right to left, every 16 s
  function birds(t) {
    const T = 16, n = Math.floor((t + 13.5) / T), u = (t + 13.5) - n * T, size = 4 + Math.floor(rnd(n + 300) * 3); if (u > 13) return;
    plane(far);
    for (let k = 0; k < size; k++) {
      const x = W + 30 - u * 58 + Math.ceil(k / 2) * 21 + rnd(k + n) * 6, y = 44 + rnd(n + 310) * 12 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 9 + Math.sin(u * 1.3 + k) * 3;
      const f = Math.sin(u * 11 + k * 1.3), glide = Math.sin(u * 0.9 + k) > 0.75, w = glide ? 0 : Math.round(f * 3);
      // seen from the side, flying left: beak, head, body and tail, then two wings that beat up and down together
      rect(x - 6, y, 2, 1, BIRD); rect(x - 4, y - 1, 3, 2, BIRD); rect(x - 2, y, 6, 2, BIRD); rect(x + 4, y, 3, 1, BIRD);
      for (let i = 0; i < 5; i++) { const h = Math.round((w * 2 * (i + 1)) / 5) + (glide ? 1 : 0); rect(x - 1 + i, y - h + (w < 0 ? 1 : 0), i < 3 ? 3 : 2, i < 3 ? 2 : 1, BIRD); }
    }
  }
  function butterflies(t) {
    for (let k = 0; k < 7; k++) {
      const x = sx(near, (k + 0.45) * (near.loop / 7) + Math.sin(t * 0.7 + k) * 26 + Math.sin(t * 1.9 + k * 3) * 8), y = 106 + Math.sin(t * 1.1 + k * 2) * 9 + Math.sin(t * 3.1 + k) * 3; if (x > W) continue;
      plane(near, 50);
      const open = Math.sin(t * 15 + k) > -0.1, c = WING[k % 2];
      if (open) { rect(x - 2, y - 1, 2, 2, c); rect(x + 1, y - 1, 2, 2, c); rect(x - 1, y + 1, 1, 1, c); rect(x + 1, y + 1, 1, 1, c); } else rect(x - 1, y - 2, 1, 3, c);
      rect(x, y - 1, 1, 3, DARK);
    }
  }
  function monkeys(t) {
    plane(near);
    for (const [mx, hy, ph] of MONKEYS) {
      const x0 = sx(near, mx, 60); if (x0 > W + 60) continue;
      const a = Math.sin(t * 1.5 + ph) * 0.2 * (0.75 + 0.25 * Math.sin(t * 0.31 + ph)), sag = (y) => x0 + Math.sin(a) * y * 1.15;
      for (let y = 0; y < hy + 14; y += 2) rect(sag(Math.min(y, hy)) + (y > hy ? Math.sin(t * 1.5 + ph - 0.9) * (y - hy) * 0.12 : 0), y, 1, 2, DARK);
      const hx = sag(hy), q = mod(t * 0.42 + ph, 3) | 0, ln = Math.sin(a) * 0.55;
      // the tail first, so the body covers its root; it curls as the monkey swings
      let tx = hx + 5 + ln * 24, ty = hy + 23;
      for (let k = 0; k < 13; k++) { const g = 0.75 - k * 0.3 + Math.sin(t * 2.1 + ph - k * 0.2) * 0.3; tx += Math.cos(g) * 1.8; ty += Math.sin(g) * 1.8; rect(tx, ty, 2, 2, DARK); }
      for (const [x, y, w, c] of POSES[q]) rect(hx + x + Math.round(ln * y), hy + y, w, 1, c);
      if (mod(t + ph, 3.4) < 0.15) rect(hx - 8 + Math.round(ln * 10), hy + 10, 6, 1, FACE);   // a blink
    }
  }
  return { draw(r, t) { b = r.batch; cam = Math.round(r.camera.x); mist(r.fx, t); motes(t); birds(t); water(t); leaves(t); butterflies(t); vines(t); monkeys(t); } };
}
