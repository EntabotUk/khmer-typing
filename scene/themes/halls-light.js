// Torchlight on the walls and the floor of the Lesson 5 temple. The picture holds each room unlit and in eight strengths of torchlight;
// for every dot near a flame this picks the one that fits, and mixes neighbouring strengths in a fine checker so the edge is soft.
// Only the patches where the light changed are written and sent to the graphics card.
import { dotAt } from './halls.js';
const ROWS = 138, LEVELS = [0, 0.09, 0.18, 0.28, 0.4, 0.54, 0.7, 0.88, 1.08];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** @param {any} layer the baked wall plane @param {number} loop its length before it repeats */
export function createHallsLight(layer, loop) {
  const px = layer.albedo, w = layer.width, now = new Uint8Array(loop * ROWS);   // now: the strength each dot shows
  /** lights: { x, y, r, power }, x on the wall plane. @type {any[]} */
  let lights = [];
  let r = null;
  const near = (x, l) => { const d = (((x - l.x) % loop) + loop) % loop; return d > loop / 2 ? d - loop : d; };
  function patch(x0, x1) {   // work out columns x0..x1 anew
    x0 = Math.floor(x0); x1 = Math.ceil(x1);
    const L = lights.filter((l) => l.power > 0 && Math.abs(near((x0 + x1) / 2, l)) < l.r * 1.5 + (x1 - x0) / 2);
    let touched = false;
    for (let c = x0; c <= x1; c++) {
      const x = ((c % loop) + loop) % loop, D = L.map((l) => near(x, l) ** 2);
      for (let y = 0; y < ROWS; y++) {
        let a = 0;
        for (let k = 0; k < L.length; k++) { const l = L[k], dy = y - l.y, q = (D[k] + dy * dy) / (l.r * l.r); if (q < 2.2) a += l.power * Math.exp(-1.5 * q); }
        let v = 0;
        if (a > 0.02) { let i = 1; while (i < 8 && a > LEVELS[i]) i++; v = Math.min(8, Math.floor(i - 1 + (a - LEVELS[i - 1]) / (LEVELS[i] - LEVELS[i - 1]) + 0.2 + BAYER[(y & 3) * 4 + (x & 3)] * 0.6)); }
        const at = y * loop + x; if (now[at] === v) continue;
        now[at] = v;
        let col = v ? dotAt(x, y + v * ROWS) : -1; if (col < 0) col = dotAt(x, y); if (col < 0) continue;
        touched = true;
        for (let X = x; X < w; X += loop) { const i = (y * w + X) * 4; px[i] = col >> 16; px[i + 1] = (col >> 8) & 255; px[i + 2] = col & 255; }   // the start of the walk is there twice
      }
    }
    if (touched && r) for (let s = Math.floor(x0 / loop) * loop; s <= x1; s += loop) for (let X = -s; X < w; X += loop) { const a = Math.max(0, x0 + X), b = Math.min(w - 1, x1 + X); if (b >= a) r.updateLayerRect(layer.name, a, 0, b - a + 1, ROWS); }
  }
  return {
    /** the renderer that shows the plane, once there is one */
    use(renderer) { r = renderer; },
    /** put a new set of lights in place of the old one */
    set(list) { const old = lights; lights = list; for (const l of [...old, ...list]) patch(l.x - l.r * 1.5, l.x + l.r * 1.5); },
    /** move a light or change its strength */
    move(l, x, y, power) {
      const from = l.x, was = l.power; if (from === x && was === power && l.y === y) return;
      l.x = x; l.y = y; l.power = power; const R = l.r * 1.5;
      if (Math.abs(x - from) < R) patch(Math.min(x, from) - R, Math.max(x, from) + R); else { patch(from - R, from + R); patch(x - R, x + R); }
    },
    /** the colour a dot shows now, or -1 at a hole */
    colorAt(x, y) { x = ((Math.round(x) % loop) + loop) % loop; if (dotAt(x, y) < 0) return -1; const i = (y * w + x) * 4; return (px[i] << 16) | (px[i + 1] << 8) | px[i + 2]; },
  };
}
