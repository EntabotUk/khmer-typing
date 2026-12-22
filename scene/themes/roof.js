// Lesson 6 scene: the top of the temple at sunrise. A terrace with towers, galleries, naga rails and stone lions above a sea of mist.
//
// It is drawn beforehand in roof.png (rows: 0-149 the sky, 640 px, standing still; 150-299 the mist, the hills and a far temple, looping
// over 1024 px; 300-437 the roof, looping over 3072 px; 438-449 the front of the floor, 4096 px) and goes onto the engine's planes dot by
// dot, as 'unlit' colours: what is in the picture is what is seen. Everything that moves is in roof-life.js.
import { materialId } from '../engine/pixelcore.js';
import { COLORS } from './roof-data.js';
export const ROOF_PERIOD = 4096;
/** the only colours not in the picture: silk flags and wings */
export const SILK = [0x7a1f3a, 0xb8304a, 0xe86a5a, 0xf0a8a0, 0xffd8c8];
const SHEET_W = 4096, SHEET_H = 450, TALL = 138;

let dots = null;
export async function loadRoof() {
  if (dots) return;
  const img = new Image(); img.src = new URL('./roof.png', import.meta.url).href; await img.decode();
  const c = document.createElement('canvas'); c.width = SHEET_W; c.height = SHEET_H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  dots = g.getImageData(0, 0, SHEET_W, SHEET_H).data;
}

export function roofPlan(W, H, P = ROOF_PERIOD) {
  const planes = [
    { name: 'play', depth: 0, value: [8, 60] },
    { name: 'bg1', depth: 0.33, parallax: 0.75, value: [6, 80] },
    { name: 'bg2', depth: 0.7, parallax: 0.25, value: [8, 80] },
    { name: 'sky', depth: 1, parallax: 1e-6, value: [6, 90] },
  ];
  // one plain strip per plane, so that each exists; paintRoof() covers them
  const shapes = planes.map((p) => ({ id: p.name, plane: p.name, shape: { box: [0, p.name === 'play' ? TALL / H : 0, 1, p.name === 'play' ? 1 - TALL / H : 0.01] }, role: 'mass', form: { kind: 'flat' }, material: { ramp: 'stone', body: 2, cast: 'none' } }));
  const ramps = { stone: [0x1e2142, 0x2c2e56, 0x40406a, 0x5a527c, 0x786688] };
  return { version: 1, size: [W, H], scene: [W + P, H], start: [0, 1], seed: 6, tones: 'local', source: { kind: 'brief' }, palette: { colors: [...COLORS, ...SILK], ramps }, planes, shapes,
    light: { key: { azimuth: 90, elevation: 30, behind: false, color: 0xffe6ac, intensity: 1 }, fill: { near: 0.6, far: 0.6 }, haze: { color: 0xc0a0ac, from: 0, to: 0.02 }, lamps: [], mirrors: [] }, motion: [], regions: [] };
}

/** the stage that puts the picture on the planes, in pieces so the page keeps running */
export const paintRoof = (layerOf) => ({ name: 'roof', *paint(ctx) {
  const mat = materialId({ unlit: true });
  for (const [plane, row, y0, rows, loop] of [['sky', 0, 0, 150, 640], ['bg2', 150, 0, 150, 1024], ['bg1', 300, 0, TALL, 3072], ['play', 438, TALL, 12, 4096]]) {
    const pb = ctx.layers[layerOf[plane]], z = ctx.defs[layerOf[plane]].z;
    for (let y = 0; y < rows; y++) {
      pb.brush({ z, occ: 0, emis: 0, nx: 0, ny: 0, mat, ztest: false });
      for (let x = 0; x < pb.w; x++) { const i = ((row + y) * SHEET_W + x % loop) * 4; if (dots[i + 3]) pb.put(x, y0 + y, (dots[i] << 16) | (dots[i + 1] << 8) | dots[i + 2]); }
      if (y % 8 === 7) yield;
    }
    pb.brush({ mat: 0, ztest: true });
  }
} });
