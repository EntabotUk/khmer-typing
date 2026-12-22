// What moves in the Lesson 2 village at sunrise: swaying sugar palms, drifting clouds, smoke from the houses, wind over
// the rice, the sun's glitter on the water, a flock of birds now and then, and in the paddy egrets, water buffalo (one
// with a child on its back) and farmers planting rice. Everything is drawn per frame on the depth of a background
// plane, in flat silhouette tones, so it sits behind the letters and the enemies.
import { liveStyle } from '../engine/pixelcore.js';

const INK = 0x0e0608, INK2 = 0x2a1618, BIRD = 0x2a161a, PALE = 0xfff0b0, PALE2 = 0xf4bc64, SHOOT = 0x828a36, SHOOT2 = 0x627028;
const CLOUD = [0x2e1a22, 0x4e2a2c, 0x7c3e34, 0xb45c3c, 0xe48a4e], GLINT = [0xf8c870, 0xfff0c0], RIPPLE = [0xd88c48, 0xf4bc64], SMOKE = [0xe8964a, 0xd88c48, 0xb45c3c];
const HZ = 98, PAD = HZ + 19, TEMPLE = 730;   // the horizon, the top of the paddy and the temple's place on bg3, as in village.js
const rnd = (n) => { n = Math.imul((n + 77) ^ (n >>> 15), 0x45d9f3b); n = Math.imul(n ^ (n >>> 13), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mod = (a, b) => ((a % b) + b) % b;

// ---- figures, worked out once from simple shapes as runs [x, y, width, colour] round the point between the feet; facing left
const inE = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const cap = (x, y, ax, ay, bx, by, r) => { const dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return (x - ax - dx * u) ** 2 + (y - ay - dy * u) ** 2 <= r * r; };
const runs = (x0, x1, y0, y1, col) => { const out = []; for (let y = y0; y < y1; y++) for (let x = x0; x < x1;) { const c = col(x, y); let e = x + 1; while (e < x1 && col(e, y) === c) e++; if (c >= 0) out.push([x, y, e - x, c]); x = e; } return out; };
const hat = (x, y, cx, cy, rx, h) => y <= cy && y > cy - h && Math.abs(x - cx) <= rx * (1 - (cy - y) / h) + 0.4;

// a water buffalo: head up, half way, and down to the grass; rider: a child in a palm-leaf hat
const buffalo = (rider) => [0, 1, 2].map((q) => {
  const [hx, hy] = [[-16, -14], [-17, -10], [-17, -5]][q];
  return runs(-28, 18, -36, 1, (x, y) => {
    if (cap(x, y, hx + 2, hy - 2, hx + 5, hy - 6, 1.1) || cap(x, y, hx + 5, hy - 6, hx + 10, hy - 7, 0.9)) return INK;                 // the horn, swept back
    if (inE(x, y, hx, hy, 3.4, 2.7) || cap(x, y, hx - 1, hy + 0.5, hx - 5, hy + 2.5, 1.8) || cap(x, y, hx + 2, hy, -8, -13, 3.2)) return INK;
    if (cap(x, y, hx + 3, hy - 1, hx + 6, hy + 1, 0.9)) return INK2;                                                                  // the ear
    if (inE(x, y, 1, -12, 12, 6) || inE(x, y, -6, -14, 6, 4.6) || inE(x, y, 10, -12.5, 5, 5)) return y < -16 ? INK2 : INK;
    if (cap(x, y, -7, -9, -8, 0, 1.5) || cap(x, y, -3, -9, -3, 0, 1.4) || cap(x, y, 8, -9, 9, 0, 1.4) || cap(x, y, 12, -10, 13, 0, 1.5)) return INK;
    if (rider) { if (hat(x, y, 0, -28, 5.4, 4) || inE(x, y, 0, -27, 2.3, 2.4) || cap(x, y, 1, -24, 2, -19, 2.1) || cap(x, y, 1, -19, -2, -13, 1.3) || cap(x, y, 0, -23, -5, -19, 0.9)) return INK; }
    return -1;
  });
});
const COW = buffalo(false), COWBOY = buffalo(true);
// a farmer in a palm-leaf hat: bent down planting, half way up, standing
const FARMER = [[-6, -14, -10, -2], [-3, -16, -8, -7], [0, -17, -5, -11]].map(([sx, sy, ax, ay]) => runs(-20, 10, -28, 1, (x, y) => {
  const bent = sy > -15, hx = sx - (bent ? 3 : 1), hy = sy - (bent ? 3 : 4);
  if (hat(x, y, hx, hy - 1, 5.6, 4.4) || inE(x, y, hx, hy, 2.1, 2.3)) return INK;
  if (cap(x, y, 1, -10, sx, sy, 2.3) || cap(x, y, sx, sy, ax, ay, 1.1)) return INK;
  if (cap(x, y, 0, -10, -1, 0, 1.4) || cap(x, y, 2, -10, 3, 0, 1.4)) return INK;
  if (ax === -10 ? false : cap(x, y, ax, ay, ax - 1, ay - 4, 0.9)) return SHOOT2;   // the seedlings in hand
  return -1;
}));
// an egret in the shallows: neck up, and dipping
const EGRET = [0, 1].map((q) => runs(-14, 8, -20, 1, (x, y) => {
  if (inE(x, y, 0, -8, 4.6, 2.4) || cap(x, y, 3, -8, 6, -6, 1)) return PALE;
  if (q === 0 ? cap(x, y, -3, -9, -4, -12, 1) || cap(x, y, -4, -12, -3, -16, 0.9) || cap(x, y, -3, -16, -5, -17, 1) : cap(x, y, -3, -9, -6, -9, 1) || cap(x, y, -6, -9, -8, -4, 0.9)) return PALE;
  if (q === 0 ? cap(x, y, -6, -17, -9, -16, 0.6) : cap(x, y, -8, -4, -9, -1, 0.6)) return PALE2;
  if (cap(x, y, -1, -6, -1, 0, 0.55) || cap(x, y, 1, -6, 2, 0, 0.55)) return INK2;
  return -1;
}));

// who is where along the paddy (bg1 px): [kind, x, foot line, phase]
const CAST = [
  ['egret', 300, 124, 0], ['egret', 334, 127, 2.2], ['cow', 800, 125, 0.5], ['egret', 846, 128, 4],
  ['farmer', 1560, 125, 0], ['farmer', 1606, 128, 1.7], ['farmer', 1500, 127, 3.1], ['cowboy', 2190, 126, 1.4], ['egret', 2246, 124, 1],
  ['egret', 2720, 126, 3], ['farmer', 3080, 126, 0.8], ['cow', 3420, 126, 2.6], ['cow', 3476, 123, 4.2], ['egret', 3890, 125, 5], ['cowboy', 4230, 126, 3.3],
];

/** @param {{ clouds: any[], palms: any[], houses: any[], crown: string[] | null }} live what the plan left for this @param {any} stack @param {number} P loop @param {number} W @param {number} H */
export function createVillageLife(live, stack, P, W, H) {
  const zOf = (name) => stack.layers.find((l) => l.name === name).z;
  const at = (z, par) => ({ par, z, loop: P * par, S: liveStyle({ z, occ: 0, emis: 0, emisGI: 0, outline: null, shade: 'flat' }) });
  const near = at(zOf('bg1') - 0.006, 0.75), mid = at(zOf('bg2') - 0.006, 0.5), far = at(zOf('bg3') - 0.006, 0.25), high = at(1, 0);
  const crown = (live.crown || []).map((row) => [...row.matchAll(/#+/g)].map((m) => [m.index, m[0].length])), CW = 22;
  const SUNX = Math.round(W * 0.76);
  let b = null, cam = 0;
  const plane = (L, emis = 0) => { L.S.emis = emis; b.style(L.S); };
  // plane px → screen px, wrapped so a thing leaving one end of the loop comes back at the other
  const sx = (L, x, margin = 40) => mod(x - cam * L.par + margin, L.loop) - margin;
  const rect = (x, y, w, h, c) => b.rect(Math.round(cam + x), Math.round(y), w, h, c);
  const figure = (F, x, y) => { const X = Math.round(x); for (const [dx, dy, w, c] of F) rect(X + dx, y + dy, w, 1, c); };

  function clouds(t) {
    live.clouds.forEach(([x0, y, w, h, lit], i) => {
      const x = mod(x0 + t * (1.2 + (i % 4) * 0.7) + 190, W + 380) - 190, rows = Math.round(h);
      plane(high);
      for (let r = 0; r < rows; r++) { const v = (r + 0.5) / rows * 2 - 1, half = (w / 2) * Math.sqrt(1 - v * v); rect(x + w / 2 - half, y + r, Math.round(half * 2), 1, CLOUD[Math.max(0, lit - 1)]); }
      rect(x + 12, y + h * 0.55, w - 24, 1, CLOUD[lit]); rect(x + 22, y + h * 0.55 + 1, w - 48, 1, CLOUD[lit]);
    });
  }
  // the glitter under the sun keeps to the sun, which stands still; ripples wander over the rest of the water
  function water(t) {
    for (const [L, y0, n, wide] of [[far, HZ + 1, 9, 22], [near, PAD + 1, 8, 26]]) {
      if (Math.abs(sx(far, TEMPLE, 100) - SUNX) < 96) break;   // the temple hides the sun, so nothing glitters
      for (let k = 0; k < n; k++) {
        const f = Math.floor(t * 5 + k * 0.37), w = Math.max(2, Math.round((wide - k * 2) * (0.45 + 0.55 * rnd(f * 13 + k * 7))));
        plane(L, 110 - k * 9); rect(SUNX - w / 2 + rnd(f * 5 + k) * 6 - 3, y0 + k * (L === far ? 1.2 : 1.8), w, 1, GLINT[k < 3 ? 1 : 0]);
      }
    }
    for (let k = 0; k < 44; k++) {
      const c = t * (0.3 + rnd(k) * 0.25) + rnd(k + 9), n = Math.floor(c), u = c - n, w = Math.round(Math.sin(u * Math.PI) * (5 + rnd(k + 3) * 11)); if (w < 1) continue;
      const x = sx(near, rnd(k * 31 + n * 7) * near.loop + u * 5); if (x > W) continue;
      plane(near, 45); rect(x - w / 2, PAD + 2 + Math.floor(rnd(k * 17 + n) * 12), w, 1, RIPPLE[k % 2]);
    }
  }
  // wind over the rice: a lighter wave runs along the field
  function rice(t) {
    plane(mid);
    const s0 = Math.ceil((cam * 0.5) / 3) * 3;
    for (let lx = s0; lx < s0 + W + 3; lx += 3) {
      const m = mod(lx, mid.loop), g = Math.sin((m * Math.PI * 2 * 24) / mid.loop - t * 1.5) + 0.5 * Math.sin((m * Math.PI * 2 * 61) / mid.loop - t * 2.3);
      if (g > 0.55) rect(lx - cam * 0.5, HZ + 9 + (g > 1 ? 0 : 1), 1, 3, g > 1 ? SHOOT : SHOOT2);
    }
  }
  function palms(t) {
    plane(mid);
    for (const [px, base, h, lean, flip] of live.palms) {
      const x = sx(mid, px); if (x > W + 30) continue;
      const wind = Math.sin(t * 0.9 + px * 0.021) * 1.7 + Math.sin(t * 2.1 + px * 0.05) * 0.6, top = base - h, k = h / 90;
      for (let y = top + 14, y1; y < base; y = y1) {   // the trunk, bending more toward the top
        const at = (yy) => { const f = (yy - top) / h; return Math.round(lean * (1 - f) + wind * k * (1 - f) * (1 - f)); }, dx = at(y), thick = (y - top) / h > 0.75; y1 = y + 1;
        while (y1 < base && at(y1) === dx && (y1 - top) / h > 0.75 === thick) y1++;
        rect(x + dx, y, thick ? 3 : 2, y1 - y, INK);
      }
      const cx = x + Math.round(lean + wind * k) - 10;
      for (let r = 0; r < crown.length; r++) {   // the crown: its top leans further, the outer fronds lift and fall
        const sh = r < 12 ? Math.round(wind * k * (6 - r) * 0.09) : 0;
        for (const [i, n] of crown[r]) { const a = flip ? CW - i - n : i, out = r < 12 && (a + n <= 5 || a >= CW - 5); rect(cx + a + sh, top + r + (out ? Math.round(Math.sin(t * 2.6 + px + (a < 9 ? 0 : 2)) * 0.8) : 0), n, 1, INK); }
      }
    }
  }
  function houses(t) {
    live.houses.forEach(([hx, w, lit, ground], i) => {
      const x = sx(mid, hx, 90); if (x > W + 60) return;
      if (lit) { plane(mid, 80 + Math.round(40 * Math.sin(t * 7 + i) * Math.sin(t * 3.1 + i * 2))); rect(x + Math.round(w * 0.3), ground - 15, 3, 2, GLINT[Math.sin(t * 5.3 + i * 3) > 0.5 ? 1 : 0]); }
      if (i % 3 === 2) return;   // two houses in three have a cooking fire going
      // puffs rise from the back of the roof, swell, bend with the breeze and thin out; they hang in front of the sky
      // only, each part one tone darker than the band of sky behind it, so they read as haze
      const y0 = ground - 16 - Math.round(w * 0.3), x1 = x + w * 0.72;
      plane(high);
      for (let k = 0; k < 12; k++) {
        const u = mod(t * 0.085 + k / 12 + i * 0.31, 1), R = 1 + u * 3.6 * (1 - Math.max(0, u - 0.6) * 2), cx = x1 + u * u * 20 + Math.sin(u * 7 - t * 0.9 + i) * (1 + u * 3), cy = y0 - u * 42;
        for (let r = -Math.round(R); r <= R; r++) { const half = Math.sqrt(Math.max(0, R * R - r * r)) * 1.2; if (half >= 0.5) rect(cx - half, cy + r, Math.max(1, Math.round(half * 2)), 1, SMOKE[cy + r >= 74 ? 0 : cy + r >= 60 ? 1 : 2]); }
      }
    });
  }
  // birds: a loose line of egrets crosses the sky, right to left, every 18 s
  function birds(t) {
    const T = 18, n = Math.floor((t + 15) / T), u = t + 15 - n * T, size = 5 + Math.floor(rnd(n + 300) * 3); if (u > 15.5) return;
    plane(far);
    for (let k = 0; k < size; k++) {
      const row = Math.ceil(k / 2), x = W + 30 - u * 52 + row * 18 + rnd(k + n) * 5, y = 42 + rnd(n + 310) * 10 + (k % 2 ? 1 : -1) * row * 5 + Math.sin(u * 1.1 + k) * 2;
      const glide = Math.sin(u * 0.8 + k) > 0.8, w = glide ? 0 : Math.round(Math.sin(u * 8 + k * 1.1) * 3);
      rect(x - 6, y, 2, 1, BIRD); rect(x - 4, y - 1, 3, 2, BIRD); rect(x - 2, y, 6, 2, BIRD); rect(x + 4, y, 5, 1, BIRD);
      for (let i = 0; i < 5; i++) { const h = Math.round((w * 2 * (i + 1)) / 5) + (glide ? 1 : 0); rect(x - 1 + i, y - h + (w < 0 ? 1 : 0), i < 3 ? 3 : 2, i < 3 ? 2 : 1, BIRD); }
    }
  }
  function paddy(t) {
    for (const [kind, lx, y, ph] of CAST) {
      const x = sx(near, lx, 50); if (x > W + 50) continue;
      plane(near);
      if (kind === 'egret') { const dip = mod(t * 0.23 + ph, 1.7) < 0.28; plane(near, 20); figure(EGRET[dip ? 1 : 0], x, y); }
      else if (kind === 'farmer') { const c = mod(t * 0.28 + ph, 1); figure(FARMER[c < 0.55 ? 0 : c < 0.63 || c > 0.93 ? 1 : 2], x, y); }
      else {
        const c = mod(t * 0.11 + ph, 1);
        figure((kind === 'cow' ? COW : COWBOY)[c < 0.45 ? 0 : c < 0.5 || c > 0.95 ? 1 : 2], x, y);
        let tx = x + 14, ty = y - 15; const flick = Math.sin(t * 1.7 + ph) * Math.max(0, Math.sin(t * 0.6 + ph)) * 0.9;   // the tail
        for (let k = 0; k < 9; k++) { const g = 1.35 - flick * (k / 6); tx += Math.cos(g) * 1.3; ty += Math.sin(g) * 1.3; rect(tx, ty, k > 6 ? 2 : 1, 2, INK); }
      }
      if (kind !== 'egret') { plane(near, 45); const r = Math.sin(t * 1.4 + ph); rect(x - 9 + r * 2, y + 1, 16, 1, RIPPLE[1]); rect(x - 4 - r * 2, y + 3, 9, 1, RIPPLE[0]); }   // rings round the feet
    }
  }
  return { draw(r, t) { b = r.batch; cam = Math.round(r.camera.x); clouds(t); birds(t); water(t); rice(t); palms(t); houses(t); paddy(t); } };
}
