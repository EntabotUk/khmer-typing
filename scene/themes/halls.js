// Lesson 5 scene: a walk through the inside of the temple by night. The entrance with the last sunlight, the moonlit gallery, the
// hall of carvings, the shrine of Vishnu, and the stairs going down into the flooded depths; then round to the entrance again.
//
// The rooms are drawn beforehand in halls.png (rows: 0-137 the rooms with every flame out and holes where the outside shows, then
// eight times 138 rows with what changes under torchlight, weak to strong, 1242-1391 the view outside, 1392-1403 the front of the floor).
// They go onto the engine's planes dot by dot, as 'unlit' colours: what is in the picture is what is seen. halls-light.js lets the
// light of the torches and lanterns fall on them; everything that moves is in halls-life.js.
import { materialId } from '../engine/pixelcore.js';
import { COLORS } from './halls-data.js';
export const FLAME = [0x8a2c10, 0xe0641c, 0xffb43c, 0xfff3cf];   // the only colours not in the picture
export const HALLS_PERIOD = 4416;
const ROOMS = HALLS_PERIOD * 0.75, OUTSIDE = HALLS_PERIOD * 0.5, SHEET_W = HALLS_PERIOD, SHEET_H = 1404, TALL = 138;

/** the picture's dots, 4 bytes each; loaded once */
let dots = null;
export async function loadHalls() {
  if (dots) return dots;
  const img = new Image(); img.src = new URL('./halls.png', import.meta.url).href; await img.decode();
  const c = document.createElement('canvas'); c.width = SHEET_W; c.height = SHEET_H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  return (dots = g.getImageData(0, 0, SHEET_W, SHEET_H).data);
}
/** the colour at a dot of the sheet, or -1 where it is a hole */
export const dotAt = (x, y) => { const i = (y * SHEET_W + x) * 4; return dots[i + 3] ? (dots[i] << 16) | (dots[i + 1] << 8) | dots[i + 2] : -1; };

export function hallsPlan(W, H, P = HALLS_PERIOD) {
  const planes = [
    { name: 'play', depth: 0, value: [8, 60] },
    { name: 'bg1', depth: 0.33, parallax: 0.75, value: [6, 80] },
    { name: 'bg2', depth: 0.6, parallax: 0.5, value: [8, 80] },
    { name: 'sky', depth: 1, parallax: 1e-6, value: [6, 40] },   // never seen, but the farthest plane is always the sky
  ];
  // one plain strip per plane, so that each exists; paintHalls() covers them
  const shapes = planes.map((p) => ({ id: p.name, plane: p.name, shape: { box: [0, p.name === 'play' ? TALL / H : 0, 1, p.name === 'play' ? 1 - TALL / H : 0.01] }, role: 'mass', form: { kind: 'flat' }, material: { ramp: 'stone', body: 2, cast: 'none' } }));
  const ramps = { stone: [0x0b1020, 0x131b30, 0x1d2944, 0x2a3a5a, 0x3c5174] };
  return { version: 1, size: [W, H], scene: [W + P, H], start: [0, 1], seed: 5, tones: 'local', source: { kind: 'brief' }, palette: { colors: [...COLORS, ...FLAME], ramps }, planes, shapes,
    light: { key: { azimuth: 120, elevation: 40, behind: false, color: 0xc8d4ff, intensity: 0.9 }, fill: { near: 0.5, far: 0.5 }, haze: { color: 0x131b30, from: 0, to: 0.02 }, lamps: [], mirrors: [] }, motion: [], regions: [] };
}

/** the stage that puts the picture on the planes, in pieces so the page keeps running */
export const paintHalls = (layerOf) => ({ name: 'halls', *paint(ctx) {
  const mat = materialId({ unlit: true });
  for (const [plane, row, y0, rows, loop] of [['bg2', 1242, 0, 150, OUTSIDE], ['bg1', 0, 0, TALL, ROOMS], ['play', 1392, TALL, 12, HALLS_PERIOD]]) {
    const pb = ctx.layers[layerOf[plane]], z = ctx.defs[layerOf[plane]].z;
    for (let y = 0; y < rows; y++) {
      pb.brush({ z, occ: 0, emis: 0, nx: 0, ny: 0, mat, ztest: false });
      for (let x = 0; x < pb.w; x++) { const c = dotAt(x % loop, row + y); if (c >= 0) pb.put(x, y0 + y, c); }
      if (y % 8 === 7) yield;
    }
    pb.brush({ mat: 0, ztest: true });
  }
} });
