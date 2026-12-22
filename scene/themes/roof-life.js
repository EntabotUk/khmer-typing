// What moves on the temple roof at sunrise: birds crossing the sun, drifting mist, silk flags in the wind, the hems of the monks' robes,
// doves on the terrace that hop and peck, butterflies by the plants and petals on the breeze.
import { liveStyle, materialId } from '../engine/pixelcore.js';
import { SILK } from './roof.js';

const INK = 0x2c2e56, POLE = [0x40406a, 0xba968e, 0xffebbc], ROBE = [0x7e3018, 0xb84c1c, 0xe0701c], DOVE = { d: 0x987c8c, b: 0xf2d29c, l: 0xfff8de, k: 0x5a527c }, PETAL = [SILK[3], SILK[4], 0xffebbc];
const FLAGS = [[424, 58], [500, 58], [1444, 62], [1640, 62], [2322, 58], [2402, 58]];
const MONKS = [452, 466, 479, 1542, 2360], DOVES = [[330, 4], [560, 3], [1390, 3], [1700, 4], [2240, 5], [2470, 4], [2960, 3], [650, 2]], PLANTS = [44, 166, 262, 670, 852, 1004, 1188, 1318, 1772, 1972, 2560, 2640, 2912];
const PECK = ['.....', 'bb...', '.lbb.', '..blb', '..d.k'], STAND = ['...lb', '...bk', 'bblb.', '.bbb.', '..d..'];
const rnd = (n) => { n = Math.imul((n + 77) ^ (n >>> 15), 0x45d9f3b); n = Math.imul(n ^ (n >>> 13), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mod = (a, b) => ((a % b) + b) % b;

/** @param {any} stack @param {number} P loop @param {number} W view width */
export function createRoofLife(stack, P, W) {
  const zOf = (name) => stack.layers.find((l) => l.name === name).z, mat = materialId({ unlit: true });
  const at = (z, par) => ({ par, z, loop: P * par, S: liveStyle({ z, occ: 0, emis: 0, emisGI: 0, outline: null, shade: 'flat', mat }) });
  const roof = at(zOf('bg1') - 0.006, 0.75), far = at(zOf('bg2') - 0.006, 0.25), air = at(zOf('bg1') - 0.02, 0.75);
  let b = null, cam = 0;
  const seen = (L, x, m = 40) => { const s = mod(x - cam * L.par + m, L.loop) - m; return s < W + m ? Math.round(s) : null; };
  const rect = (x, y, w, h, c) => b.rect(Math.round(cam + x), Math.round(y), w, h, c);

  function birds(t) {   // two flocks, always somewhere in the sky
    b.style(far.S);
    for (let k = 0; k < 13; k++) {
      const flock = k < 7 ? 0 : 1, u = mod(t * (flock ? 15 : 10) + flock * 420 + k * 11 + rnd(k) * 9, 860), x = flock ? u - 100 : 740 - u, y = (flock ? 24 : 42) + rnd(k + 5) * 17 + Math.sin(t * 0.6 + k) * 3, w = Math.sin(t * (flock ? 8 : 6.4) + k * 1.9), up = w > 0.3 ? -1 : w < -0.3 ? 1 : 0;
      rect(x, y, 1, 1, INK); rect(x - 2, y + up, 2, 1, INK); rect(x + 1, y + up, 2, 1, INK); if (up) { rect(x - 3, y + up * 2, 1, 1, INK); rect(x + 3, y + up * 2, 1, 1, INK); }
    }
  }
  function flags(t) {   // long silk pennants on thin poles
    b.style(roof.S);
    FLAGS.forEach(([fx, top], k) => {
      const x = seen(roof, fx); if (x === null) return;
      rect(x, top, 1, 128 - top, POLE[1]); rect(x + 1, top, 1, 128 - top, POLE[0]); rect(x, top - 2, 2, 2, POLE[2]);
      for (let i = 0; i < 25; i++) {
        const y = top + 2 + Math.sin(t * 3.1 - i * 0.36 + k * 2) * (i / 24) * 3.4 + i * 0.22, h = i > 21 ? 2 : i > 17 ? 4 : 6, s = Math.cos(t * 3.1 - i * 0.36 + k * 2);
        rect(x + 2 + i, y, 1, h, SILK[s > 0.35 ? 2 : s > -0.45 ? 1 : 0]); if (h > 3) rect(x + 2 + i, y + (h >> 1), 1, 1, POLE[2]);
      }
    });
  }
  function monks(t) {   // the wind plays with the hem of each robe
    b.style(roof.S);
    MONKS.forEach((mx, k) => { const x = seen(roof, mx); if (x === null) return; for (let i = 0; i < 5; i++) { const w = Math.round(1.2 + Math.sin(t * 2.6 - i * 0.7 + k) * 1.2 * (i / 4)); if (w > 0) rect(x + 4, 125 + i - 1, w, 1, ROBE[i % 2 + (w > 1 ? 1 : 0)]); } });
  }
  function doves(t) {
    b.style(air.S);
    DOVES.forEach(([x0, n], g) => { for (let k = 0; k < n; k++) {
      const s = g * 9 + k, T = 2.2 + rnd(s) * 2.6, q = t / T + rnd(s + 40), m = Math.floor(q), u = (q - m) * T, spot = (i) => x0 + k * 13 + rnd(s * 17 + i) * 9, a = spot(m), c = spot(m + 1), hop = u < 0.35, x = seen(air, hop ? a + (c - a) * u / 0.35 : c); if (x === null) continue;
      const dir = c > a ? 1 : -1, F = !hop && Math.sin(t * 4.2 + s * 2) > 0.1 && rnd(m + s) > 0.35 ? PECK : STAND, y = 130 + s % 3 - (hop ? Math.round(Math.sin(u / 0.35 * Math.PI) * 3) : 0);
      F.forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] !== '.') rect(x + (dir > 0 ? i : 4 - i), y - 4 + j, 1, 1, DOVE[row[i]]); });
    } });
  }
  function butterflies(t) {
    b.style(air.S);
    PLANTS.forEach((px, k) => { const x = seen(air, px + Math.sin(t * 0.7 + k * 2) * 15 + Math.sin(t * 1.9 + k) * 4); if (x === null) return; const y = 114 + Math.sin(t * 1.3 + k * 3) * 7, open = Math.sin(t * 15 + k) > 0; rect(x, y, 1, 2, INK); rect(x - (open ? 2 : 1), y - 1, open ? 2 : 1, 2, SILK[2 + k % 2]); rect(x + 1, y - 1, open ? 2 : 1, 2, SILK[2 + k % 2]); });
  }
  function petals(t) {
    b.style(air.S);
    for (let k = 0; k < 64; k++) { const v = 7 + rnd(k) * 9, x = seen(air, rnd(k + 100) * air.loop - t * (9 + rnd(k + 30) * 10) + Math.sin(t * 1.4 + k) * 6); if (x === null) continue; rect(x, mod(rnd(k + 60) * 140 + t * v, 140), Math.sin(t * 4 + k * 2) > 0 ? 2 : 1, 1, PETAL[k % 3]); }
  }
  function mist(r, t) {   // banks drifting over the hills and, thin, behind the rails
    const fx = r.fx;
    for (const [L, n, y, w, h, a, v, dy] of [[far, 6, 106, 190, 9, 0.34, 3.2, 1], [far, 5, 120, 230, 10, 0.4, -4.5, 2]]) {
      fx.style({ blend: 'alpha', lit: false, gain: 1, z: L.z - 0.004, air: true });
      fx.veilStyle({ levels: 4, cell: [52, 9], wrap: 23, grain: 0.6, edge: 0.85, dither: 0.3, parallax: L.par });
      for (let k = 0; k < n; k++) { const x = mod(k * L.loop / n + t * v - cam * L.par + 260, L.loop) - 260; if (x < W + 260) fx.veil(Math.round(cam + x), y + Math.sin(t * 0.3 + k) * dy, w, h, 0xffe5ba, a, t * 2, 0); }
    }
  }
  return { draw(r, t) { b = r.batch; cam = Math.round(r.camera.x); birds(t); mist(r, t); flags(t); monks(t); doves(t); butterflies(t); petals(t); } };
}
