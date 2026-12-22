// What moves on the Lesson 5 walk: torches, birds at sunset, bats across the moonlit windows, dust in the light, the water, mist
// that thickens the deeper you go, and the small animals of the temple: rats on the floor, frogs by the pool, a sleeping cat.
// Everything is drawn per frame on the depth of a background plane, so it sits behind the words and the enemies.
import { liveStyle, materialId } from '../engine/pixelcore.js';
import { dotAt, FLARE, FLAME } from './halls.js';

const EMBER = [0xe0641c, 0xffb43c], TEAL = [0x10575d, 0x177876, 0x25998c, 0x44bda2, 0x7cdcb9, 0xb8f2d4], WATER = [0x04141c, 0x072630, 0x0b3c46, 0x10575d, 0x177876, 0x25998c, 0x44bda2, 0x7cdcb9, 0xb8f2d4, 0xeffff0];
const DUST = [0x567092, 0x7b96b2, 0xaac3d2], GOLD = [0xab6832, 0xcf8d47, 0xeab56a], BAT = 0x06080f, BIRD = 0x120a0a, STAR = [0x7b96b2, 0xdcebea], CAT = [0x382c34, 0x745046, 0xb0866c];
const TORCHES = [[1280, 69], [1460, 69], [1640, 69], [1820, 69], [2000, 69], [2674, 69]], SHRINE = 2320, SLEEPER = [2438, 134], POOL = [2846, 3254, 107, 134];
// [from, to, floor row, seed, big]
const RATS = [[70, 360, 131, 3], [390, 600, 127, 8], [690, 930, 130, 12], [900, 1230, 133, 17, 1], [1320, 1600, 131, 23, 1], [1500, 1960, 133, 29, 1], [1700, 1970, 130, 34, 1], [2040, 2250, 131, 41], [2480, 2620, 130, 47], [2690, 2740, 133, 52]];
const FROGS = [[2812, 133, 1], [2838, 130, -1], [3266, 132, -1]];
const RAT = { light: { d: 0x382c34, b: 0x745046, l: 0xb0866c, e: 0xfff3cf, p: 0xd678a0, t: 0xb0866c }, dark: { d: 0x120a0a, b: 0x382c34, l: 0x745046, e: 0xfff3cf, p: 0xd678a0, t: 0x745046 } };
const RUN_A = ['..........lb....', '...bbbbbb.bbb...', '..blllllbbbbeb..', '.bbbbbbbbbbbbbbp', '.dbbbbbbbbbbd...', 'dd..d.....d..d..'], RUN_B = ['..........lb....', '...bbbbbb.bbb...', '..blllllbbbbeb..', '.bbbbbbbbbbbbbbp', '..dbbbbbbbbd....', '....dd...dd.....'];
const STAND = ['..........lb....', '...bbbbbb.bbb...', '..blllllbbbbeb..', '.bbbbbbbbbbbbbbp', '.dbbbbbbbbbbd...', '..dd......dd....'], SIT = ['....lb..', '....bbb.', '....bbeb', '....bbbp', '..bbbb..', '.blbbbp.', '.bbbbb..', 'bbbbbb..', '.ddbdd..'];
const FROG_C = { d: 0x103c34, b: 0x307a54, l: 0x70b470, e: 0xfff3cf }, FROG = ['.....ll.', '..bbbeb.', '.bllbbbb', 'bbbbbbb.', 'dd.b.dd.'], FROG_JUMP = ['.....ll.', '...bbeb.', '..bllbbb', '.bbbb.d.', 'dd.......'.slice(0, 8)];
const rnd = (n) => { n = Math.imul((n + 77) ^ (n >>> 15), 0x45d9f3b); n = Math.imul(n ^ (n >>> 13), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mod = (a, b) => ((a % b) + b) % b, clamp = (v) => Math.max(0, Math.min(1, v));

/** @param {any} stack @param {number} P loop @param {number} W view width */
export function createHallsLife(stack, P, W) {
  const zOf = (name) => stack.layers.find((l) => l.name === name).z, mat = materialId({ unlit: true });
  const at = (z, par) => ({ par, z, loop: P * par, S: liveStyle({ z, occ: 0, emis: 0, emisGI: 0, outline: null, shade: 'flat', mat }) });
  const wall = at(zOf('bg1') - 0.006, 0.75), front = at(zOf('bg1') - 0.012, 0.75), out = at(zOf('bg2') - 0.006, 0.5), over = at(zOf('bg1') - 0.02, 0.75);   // over: in front of the mist
  let b = null, cam = 0;
  const plane = (L) => b.style(L.S), sx = (L, x, margin = 60) => mod(x - cam * L.par + margin, L.loop) - margin;   // plane px to screen px, wrapped
  const rect = (x, y, w, h, c) => b.rect(Math.round(cam + x), Math.round(y), w, h, c);
  const seen = (L, x, m = 60) => { const s = sx(L, x, m); return s < W + m ? s : null; };

  // where each torch's light changes when it flares: runs of dots, sorted by how far they are from the flame
  const flares = TORCHES.map(([tx, ty]) => {
    const runs = [];
    for (let y = 8; y < 134; y++) for (let x = tx - 88; x < tx + 88;) {
      const X = mod(x, wall.loop), c = dotAt(X, y + FLARE); let n = 1; if (c < 0) { x++; continue; }
      while (n < 24 && dotAt(mod(x + n, wall.loop), y + FLARE) === c) n++;
      const d = Math.hypot(x + n / 2 - tx, (y - ty + 8) * 1.1); if (d < 88 && n > 1) runs.push([d + rnd(x * 7 + y * 131) * 14, x - tx, y, n, c]); x += n;
    }
    return runs.sort((p, q) => p[0] - q[0]);
  });

  function flame(x, y, t, i) {
    const f = Math.sin(t * 9 + i * 2) + Math.sin(t * 14.3 + i * 5), lean = f > 1.1 ? 1 : f < -1.2 ? -1 : 0, tall = Math.round((11 + (f > -0.4 ? 1 : 0) + (f > 1 ? 1 : 0)));
    for (let k = 0; k < tall; k++) { const u = k / tall, w = Math.max(1, Math.round((1 - u) * 8 * (u < 0.15 ? 0.75 : 1))), X = x + (u > 0.5 ? lean : 0); rect(X - (w >> 1) - 1, y - k, w + 2, 1, FLAME[0]); rect(X - (w >> 1), y - k, w, 1, FLAME[1]); if (w > 2) rect(X - ((w - 2) >> 1), y - k, w - 2, 1, FLAME[2]); if (w > 4) rect(X - ((w - 4) >> 1), y - k, w - 4, 1, FLAME[3]); }
  }
  function torches(t) {
    TORCHES.forEach(([tx, y], i) => {
      const x = seen(wall, tx, 100); if (x === null) return;
      const f = clamp(0.36 + 0.3 * Math.sin(t * 5.1 + i * 2.3) + 0.22 * Math.sin(t * 11.7 + i * 4)), reach = 14 + Math.round(f * 5) * 11;
      plane(wall); for (const [d, dx, ry, n, c] of flares[i]) { if (d > reach) break; const X = x + dx; if (X < W && X + n > 0) rect(X, ry, n, 1, c); }
      plane(front); flame(x, y, t, i);
      for (let k = 0; k < 5; k++) { const u = mod(t * (0.35 + k * 0.03) + k / 5 + i * 0.3, 1); if (u < 0.85) rect(x + Math.sin(u * 7 + k * 2 + i) * 6 * u, y - 9 - u * 30, 1, 1, EMBER[u > 0.45 ? 0 : 1]); }
    });
  }
  const wings = (x, y, up, c) => { rect(x - 1, y, 2, 2, c); rect(x - 4, y + (up ? -1 : 0), 3, 1, c); rect(x + 1, y + (up ? -1 : 0), 3, 1, c); rect(x - 6, y + (up ? -2 : 1), 2, 1, c); rect(x + 4, y + (up ? -2 : 1), 2, 1, c); };
  function outside(t) {   // behind the walls: birds going home before the sun, stars and bats behind the bars
    plane(out);
    for (let k = 0; k < 7; k++) { const u = mod(t * 9 + k * 13 + rnd(k) * 20, 420), x = seen(out, 20 + u); if (x === null) continue; const y = 56 + rnd(k + 5) * 16 + Math.sin(t + k) * 2, up = Math.sin(t * 6 + k * 2) > 0 ? 1 : 0; rect(x, y, 1, 1, BIRD); rect(x - 2, y - up, 2, 1, BIRD); rect(x + 1, y - up, 2, 1, BIRD); }
    for (let k = 0; k < 44; k++) { const x = seen(out, 440 + rnd(k + 20) * 750); if (x === null) continue; const s = Math.sin(t * (0.8 + rnd(k) * 1.4) + k * 2); if (s > -0.3) rect(x, 43 + rnd(k + 70) * 24, 1, 1, STAR[s > 0.6 ? 1 : 0]); }
    for (let k = 0; k < 9; k++) { const u = mod(t * 34 + rnd(k + 30) * 70, 1100), x = seen(out, 400 + u); if (x === null || u > 800) continue; wings(x, 58 + rnd(k + 40) * 22 + Math.sin(t * 2.6 + k * 1.7) * 6, Math.sin(t * 17 + k * 2) > 0, BAT); }
  }
  function bats(t) {   // now and then two or three come inside and cross the gallery
    const T = 13, n = Math.floor(t / T), u = t - n * T; if (u > 9) return; plane(front);
    for (let k = 0; k < 3; k++) { const x = seen(front, 660 + u * 72 - k * 24 + rnd(n + k) * 14); if (x !== null && 660 + u * 72 - k * 24 < 1256) wings(x, 34 + k * 5 + Math.sin(u * 2.4 + k * 1.9) * 9, Math.sin(t * 16 + k * 2) > 0, BAT); }
  }
  function dust(t) {   // specks turning in the light: gold at the entrance, silver under the moon and round Vishnu, sea green further down
    plane(front);
    for (const [x0, w, y0, h, n, C, seed] of [[200, 150, 60, 70, 26, GOLD, 100], [690, 560, 62, 66, 46, DUST, 200], [SHRINE - 66, 132, 24, 100, 34, DUST, 300], [2700, 540, 44, 62, 40, TEAL.slice(2, 5), 400]]) for (let k = 0; k < n; k++) {
      const x = seen(front, x0 + mod(rnd(k + seed) * w + t * (1.2 + rnd(k + seed + 50)) + Math.sin(t * 0.5 + k) * 4, w)); if (x === null) continue;
      const g = Math.sin(t * 0.9 + k * 2.4); if (g > -0.2) rect(x, y0 + mod(rnd(k + seed + 90) * h - t * (0.8 + rnd(k) * 1.2), h), 1, 1, C[g > 0.8 ? 2 : g > 0.3 ? 1 : 0]);
    }
  }
  // rats: each keeps to its own stretch of floor. It runs to a new spot, stops to sniff or sit up, and runs on.
  const sprite = (rows, x, y, dir, C) => { const w = rows[0].length; rows.forEach((row, j) => { for (let i = 0; i < w;) { const ch = row[i]; let n = 1; while (i + n < w && row[i + n] === ch) n++; if (ch !== '.') rect(x + (dir > 0 ? i : w - i - n) - (w >> 1), y - rows.length + 1 + j, n, 1, C[ch]); i += n; } }); };
  function rats(t) {
    RATS.forEach(([x0, x1, y, seed, big], k) => {
      const T = 3.6 + rnd(seed) * 2.2, q = t / T + rnd(seed + 9), n = Math.floor(q), u = (q - n) * T, spot = (m) => x0 + rnd(seed * 31 + m) * (x1 - x0);
      const a = spot(n), c = spot(n + 1), dash = Math.max(0.25, Math.abs(c - a) / 78), run = u < dash, x = seen(over, run ? a + (c - a) * (u / dash) : c); if (x === null) return;
      plane(over); const dir = c > a ? 1 : -1, C = big ? RAT.dark : RAT.light, f = Math.floor(t * 13 + k) % 2;
      const up = !run && rnd(n * 7 + seed) > 0.5 && u > dash + 0.5 && u < T - 0.4, F = run ? (f ? RUN_A : RUN_B) : up ? SIT : STAND, w = F[0].length >> 1;
      for (let i = 0; i < 9; i++) rect(x - dir * (w + i) - (dir < 0 ? 0 : 0), y - (up ? 0 : 1) - Math.round((run ? Math.sin(t * 16 - i * 0.8) * 0.8 + 1 : Math.sin(t * 2.4 - i * 0.5) * 1.1) * i / 8), 1, 1, C.t);   // the tail
      sprite(F, x, y - (run && f ? 1 : 0), dir, C); if (!run && Math.sin(t * 19 + k) > 0.2) rect(x + dir * (up ? 4 : 8), y - (up ? 5 : 2), 1, 1, C.p);   // the nose twitches
    });
  }
  function frogs(t) {   // on the steps and the edge of the pool: a throat that swells, now and then a hop on the spot
    FROGS.forEach(([fx, y, dir], k) => {
      const x = seen(over, fx); if (x === null) return; plane(over); const T = 5.2 + k * 1.3, u = mod(t + k * 2, T), hop = u < 0.5 ? Math.sin(u / 0.5 * Math.PI) * 9 : 0;
      sprite(hop > 1 ? FROG_JUMP : FROG, x, y - Math.round(hop), dir, FROG_C); if (!hop && Math.sin(t * 5 + k) > 0) rect(x + dir * 3, y - 1, 2, 1, FROG_C.l);
    });
  }
  function cat(t) {   // asleep: its side rises and falls, the tail tip moves, an ear twitches
    const x = seen(over, SLEEPER[0]); if (x === null) return; const y = SLEEPER[1]; plane(over);
    if (Math.sin(t * 1.5) > 0) { rect(x - 5, y - 9, 8, 1, CAT[1]); rect(x - 4, y - 9, 5, 1, CAT[2]); }
    const f = Math.sin(t * 0.8) > 0.4 ? 1 : 0; rect(x + 7, y - 2 - f, 2, 1, CAT[1]); rect(x + 8, y - 3 - f * 2, 1, 2, CAT[2]); if (mod(t, 5.3) < 0.18) rect(x - 12, y - 9, 1, 1, CAT[1]);
  }
  const deep = new Map(WATER.map((c, i) => [c, i]));
  function water(t) {
    const [x0, x1, y0, y1] = POOL, s0 = sx(front, x0, x1 - x0 + 20); if (s0 > W) return; plane(wall);
    const near = (x) => 1 - Math.min(1, Math.abs(x - 3070) / 210);
    for (let k = 0; k < 90; k++) {   // light sliding on the surface
      const a = Math.sin(t * (0.7 + rnd(k + 500) * 0.9) + k * 2.1); if (a < 0) continue; const row = rnd(k + 540), lx = 12 + rnd(k + 580) * (x1 - x0 - 34) + Math.sin(t * 0.4 + k) * 5, w = 2 + Math.round(a * (3 + row * 8)), y = Math.round(y0 + 1 + row * 24), X = Math.round(x0 + lx);
      if (deep.has(dotAt(X, y)) && deep.has(dotAt(X + w, y))) rect(s0 + lx, y, w, 1, WATER[Math.min(9, 5 + Math.round(near(X) * 3 + (a > 0.8 ? 1 : 0)))]);
    }
    plane(front);
    for (let k = 0; k < 4; k++) {   // drops from the roof, each with its ring
      const T2 = 3.4 + k * 0.9, q = mod(t + k * 1.7, T2), lx = [66, 172, 292, 372][k], yy = 114 + (k * 5) % 14, fall = 0.75; if (q < fall) rect(s0 + lx, 22 + (q / fall) ** 2 * (yy - 22), 1, 3, WATER[8]);
      else if (q < fall + 1.1) { const r = 1 + (q - fall) * 9; rect(s0 + lx - r, yy, Math.ceil(r * 0.6), 1, WATER[8]); rect(s0 + lx + r * 0.5, yy, Math.ceil(r * 0.6), 1, WATER[8]); rect(s0 + lx - r * 0.4, yy - 1, Math.ceil(r * 0.8), 1, WATER[7]); if (q < fall + 0.2) { rect(s0 + lx - 2, yy - 3, 1, 1, WATER[8]); rect(s0 + lx + 2, yy - 3, 1, 1, WATER[8]); } }
    }
  }
  // low mist: hardly there at the entrance, thick and sea green by the water
  function mist(r, t) {
    const fx = r.fx, n = 23, gap = front.loop / n;
    fx.style({ blend: 'alpha', lit: false, gain: 1, z: front.z - 0.004, air: true });
    fx.veilStyle({ levels: 3, cell: [48, 9], wrap: 23, grain: 0.55, edge: 0.8, dither: 0.2, parallax: front.par });
    for (let k = 0; k < n; k++) {
      const lx = k * gap + 40, x = sx(front, lx, 220); if (x > W + 220) continue; const u = clamp((lx - 420) / 2300) * clamp((3312 - lx) / 160), a = (0.05 + u * 0.36) * (lx > 1230 && lx < 2060 ? 0.55 : lx > 2800 && lx < 3290 ? 0 : Math.abs(lx - SLEEPER[0]) < 130 ? 0.45 : 1); if (a < 0.08) continue;
      fx.veil(Math.round(cam + x), 129, 130, 7 + u * 6, lx > 2560 ? 0x44bda2 : lx > 2060 ? 0x5a8a9a : 0x7b8fb0, a, t * 3, 0);
    }
  }
  return { draw(r, t) { b = r.batch; cam = Math.round(r.camera.x); outside(t); torches(t); water(t); bats(t); dust(t); cat(t); rats(t); frogs(t); mist(r, t); } };
}
