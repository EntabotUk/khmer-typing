// What moves on the Lesson 5 walk: the torch in the explorer's hand, lanterns left on the floor, birds at sunset, bats across the moonlit windows, dust in the light, the water, mist
// that thickens the deeper you go, and the small animals of the temple: rats on the floor, frogs by the pool, a sleeping cat.
// Everything is drawn per frame on the depth of a background plane, so it sits behind the words and the enemies.
import { liveStyle, materialId } from '../engine/pixelcore.js';
import { dotAt, FLAME } from './halls.js';
import { createHallsLight } from './halls-light.js';

const EMBER = [0xe0641c, 0xffb43c], TEAL = [0x10575d, 0x177876, 0x25998c, 0x44bda2, 0x7cdcb9, 0xb8f2d4], WATER = [0x04141c, 0x072630, 0x0b3c46, 0x10575d, 0x177876, 0x25998c, 0x44bda2, 0x7cdcb9, 0xb8f2d4, 0xeffff0];
const DUST = [0x567092, 0x7b96b2, 0xaac3d2], GOLD = [0xab6832, 0xcf8d47, 0xeab56a], BAT = 0x06080f, BIRD = 0x120a0a, STAR = [0x7b96b2, 0xdcebea], CAT = [0x382c34, 0x745046, 0xb0866c];
const SHRINE = 2320, SLEEPER = [2438, 134], POOL = [2846, 3254, 107, 134];
// [from, to, floor row, seed, big]
const RATS = [[70, 360, 131, 3], [390, 600, 127, 8], [690, 930, 130, 12], [900, 1230, 133, 17, 1], [1320, 1600, 131, 23, 1], [1500, 1960, 133, 29, 1], [1700, 1970, 130, 34, 1], [2040, 2250, 131, 41], [2480, 2620, 130, 47], [2690, 2740, 133, 52]];
const FROGS = [[2812, 133, 1], [2838, 130, -1], [3266, 132, -1]];
const RAT = { light: { d: 0x382c34, b: 0x745046, l: 0xb0866c, e: 0xfff3cf, p: 0xd678a0, t: 0xb0866c }, dark: { d: 0x120a0a, b: 0x382c34, l: 0x745046, e: 0xfff3cf, p: 0xd678a0, t: 0x745046 } };
const RUN_A = ['..........lb....', '...bbbbbb.bbb...', '..blllllbbbbeb..', '.bbbbbbbbbbbbbbp', '.dbbbbbbbbbbd...', 'dd..d.....d..d..'], RUN_B = ['..........lb....', '...bbbbbb.bbb...', '..blllllbbbbeb..', '.bbbbbbbbbbbbbbp', '..dbbbbbbbbd....', '....dd...dd.....'];
const STAND = ['..........lb....', '...bbbbbb.bbb...', '..blllllbbbbeb..', '.bbbbbbbbbbbbbbp', '.dbbbbbbbbbbd...', '..dd......dd....'], SIT = ['....lb..', '....bbb.', '....bbeb', '....bbbp', '..bbbb..', '.blbbbp.', '.bbbbb..', 'bbbbbb..', '.ddbdd..'];
const FROG_C = { d: 0x103c34, b: 0x307a54, l: 0x70b470, e: 0xfff3cf }, FROG = ['.....ll.', '..bbbeb.', '.bllbbbb', 'bbbbbbb.', 'dd.b.dd.'], FROG_JUMP = ['.....ll.', '...bbeb.', '..bllbbb', '.bbbb.d.', 'dd.......'.slice(0, 8)];
const rnd = (n) => { n = Math.imul((n + 77) ^ (n >>> 15), 0x45d9f3b); n = Math.imul(n ^ (n >>> 13), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mod = (a, b) => ((a % b) + b) % b, clamp = (v) => Math.max(0, Math.min(1, v));

/** @param {any} stack @param {number} P loop @param {number} W view width @param {any[]} baked the painted planes */
export function createHallsLife(stack, P, W, baked) {
  const zOf = (name) => stack.layers.find((l) => l.name === name).z, mat = materialId({ unlit: true });
  const at = (z, par) => ({ par, z, loop: P * par, S: liveStyle({ z, occ: 0, emis: 0, emisGI: 0, outline: null, shade: 'flat', mat }) });
  const wall = at(zOf('bg1') - 0.006, 0.75), front = at(zOf('bg1') - 0.012, 0.75), out = at(zOf('bg2') - 0.006, 0.5), over = at(zOf('bg1') - 0.02, 0.75), held = at(0.02, 1);   // over: in front of the mist, held: beside the explorer
  let b = null, cam = 0;
  const plane = (L) => b.style(L.S), sx = (L, x, margin = 60) => mod(x - cam * L.par + margin, L.loop) - margin;   // plane px to screen px, wrapped
  const rect = (x, y, w, h, c) => b.rect(Math.round(cam + x), Math.round(y), w, h, c);
  const seen = (L, x, m = 60) => { const s = sx(L, x, m); return s < W + m ? s : null; };

  // the flames that light the walls: the explorer's torch, the one on the wall by the flooded stairs, the lanterns still burning
  const light = createHallsLight(baked.find((l) => l.name === stack.layers.find((q) => q.name === 'bg1').name), wall.loop);
  const torch = { x: 0, y: 100, r: 100, power: 0 }, sconce = { x: 2674, y: 62, r: 78, power: 1 };
  /** @type {any[]} */ let lanterns = [];
  /** a level begins: the lanterns lie somewhere else */
  function scatter() {
    lanterns = []; const R = Math.random;
    for (let x = 60 + R() * 60; x < 2730; x += 95 + R() * 120) {
      if (Math.abs(x - SHRINE) < 62 || Math.abs(x - SLEEPER[0]) < 34 || x > 2640 && x < 2700) continue;   // not on the statue's steps, the cat or the stairs
      lanterns.push({ x: Math.round(x), y: 129 + Math.floor(R() * 4), dir: R() < 0.5 ? 1 : -1, lit: R() < 0.55, seed: Math.floor(R() * 99) });
    }
    if (!lanterns.some((l) => l.lit && l.x > 1300 && l.x < 1960)) lanterns.filter((l) => l.x > 1300 && l.x < 1960).slice(1, 2).forEach((l) => { l.lit = true; });   // the dark hall never without one
    light.set([torch, sconce, ...lanterns.filter((l) => l.lit).map((l) => ({ x: l.x - 3 * l.dir, y: l.y - 3, r: 38, power: 0.95 }))]);
  }
  scatter();

  function flame(x, y, t, i) {
    const f = Math.sin(t * 9 + i * 2) + Math.sin(t * 14.3 + i * 5), lean = f > 1.1 ? 1 : f < -1.2 ? -1 : 0, tall = Math.round((11 + (f > -0.4 ? 1 : 0) + (f > 1 ? 1 : 0)));
    for (let k = 0; k < tall; k++) { const u = k / tall, w = Math.max(1, Math.round((1 - u) * 8 * (u < 0.15 ? 0.75 : 1))), X = x + (u > 0.5 ? lean : 0); rect(X - (w >> 1) - 1, y - k, w + 2, 1, FLAME[0]); rect(X - (w >> 1), y - k, w, 1, FLAME[1]); if (w > 2) rect(X - ((w - 2) >> 1), y - k, w - 2, 1, FLAME[2]); if (w > 4) rect(X - ((w - 4) >> 1), y - k, w - 4, 1, FLAME[3]); }
  }
  function wallTorch(t) {
    const x = seen(wall, sconce.x, 120); if (x === null) return;
    light.move(sconce, sconce.x, sconce.y, 0.92 + Math.round(Math.sin(t * 5.1) * 1.4 + Math.sin(t * 11.7)) * 0.05);
    plane(front); flame(x, 69, t, 0);
    for (let k = 0; k < 5; k++) { const u = mod(t * (0.35 + k * 0.03) + k / 5, 1); if (u < 0.85) rect(x + Math.sin(u * 7 + k * 2) * 6 * u, 60 - u * 30, 1, 1, EMBER[u > 0.45 ? 0 : 1]); }
  }
  /** the torch: hand = where the explorer's hand is on the screen */
  function handTorch(t, hand) {
    const hx = Math.round(hand.x), hy = Math.round(hand.y);
    light.move(torch, mod(Math.round(cam * 0.75) + hx + 2, wall.loop), 100, 1.06 + Math.round(Math.sin(t * 6.3) * 1.3 + Math.sin(t * 13.1)) * 0.03);
    plane(held); rect(hx, hy - 6, 2, 10, 0x5c301c); rect(hx - 1, hy - 7, 4, 2, 0x824825); flame(hx + 1, hy - 8, t, 3);
    for (let k = 0; k < 3; k++) { const u = mod(t * (0.5 + k * 0.04) + k / 3, 1); if (u < 0.8) rect(hx + 1 - u * 9 + Math.sin(u * 8 + k * 2) * 3, hy - 17 - u * 20, 1, 1, EMBER[u > 0.4 ? 0 : 1]); }
  }
  const LAMP = ['mm................', 'mMmmmmmmmMm.......', 'mMoyyymyyoMMm.....', 'mMyYYymYYyMMMm....', 'mMyYYYmYYyMMMMm...', 'mMyYYYmYYyMMMMMkk.', 'mMyYYymYYyMMMMm..k', 'mMoyyymyyoMMMMm..k', 'mMmmmmmmmMMMMmmkk.', 'mmmmmmmmmmmmmm....'];
  const LIT = [0xffb43c, 0xf8d99a].map((y) => ({ m: 0x382c34, M: 0x745046, k: 0x745046, o: 0xe0641c, y, Y: 0xfff3cf })), OUT = { m: 0x131b30, M: 0x3c5174, k: 0x3c5174, o: 0x0b1020, y: 0x131b30, Y: 0x1d2944 };
  const dim = (c, f) => (Math.round((c >> 16) * f) << 16) | (Math.round(((c >> 8) & 255) * f) << 8) | Math.round((c & 255) * f);
  function lying(t) {
    plane(over);
    for (const l of lanterns) {
      const x = seen(over, l.x); if (x === null) continue;
      // its shadow: the stone under it and round its edges is darker, so it rests on the floor
      for (const [dy, half, f] of [[-1, 10, 0.5], [0, 11, 0.34], [1, 10, 0.3], [2, 7, 0.5]]) for (let i = -half; i <= half; i++) { const c = light.colorAt(l.x + i, l.y + dy); if (c >= 0) rect(x + i, l.y + dy, 1, 1, dim(c, f)); }
      sprite(LAMP, x, l.y, l.dir, l.lit ? LIT[Math.sin(t * 7 + l.seed) + Math.sin(t * 11 + l.seed * 2) > 0.6 ? 0 : 1] : OUT);
    }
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
    fx.veilStyle({ levels: 4, cell: [48, 9], wrap: 23, grain: 0.6, edge: 0.85, dither: 0.3, parallax: front.par });
    for (let k = 0; k < n; k++) {
      const lx = k * gap + 40, x = sx(front, lx, 240); if (x > W + 240 || lx > 2790 && lx < 3290) continue; const u = clamp((lx - 420) / 2300), hall = lx > 1230 && lx < 2700;
      fx.veil(Math.round(cam + x), 126, 150, 8 + u * 4, lx > 2560 ? 0x44bda2 : 0x7b8fb0, hall ? 0.15 : 0.06 + u * 0.3, t * 3, 0);
      if (hall && k % 2) fx.veil(Math.round(cam + x + 50), 108, 130, 16, 0x567092, 0.17, t * 2 + 40, 0);   // a thinner bank, higher up
    }
  }
  return {
    scatter,
    /** @param {any} r @param {number} t @param {{ x: number, y: number }} hand the explorer's hand on the screen */
    draw(r, t, hand) { b = r.batch; cam = Math.round(r.camera.x); light.use(r); outside(t); wallTorch(t); handTorch(t, hand); water(t); bats(t); dust(t); cat(t); lying(t); rats(t); frogs(t); mist(r, t); },
  };
}
