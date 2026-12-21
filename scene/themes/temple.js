// Lesson 5: inside temple ruins. A plan (world/blockout.js) of four planes, each repeating with its own period so the
// camera can wrap: a period P on the play plane is P x parallax on a plane behind it.
//
//   bg3  back wall of sandstone courses with Angkor-style windows: round balusters against the night
//   bg2  big columns with capitals and bases
//   bg1  torches on stands (the scene's lamps) and rubble on the floor
//   play the floor: stone courses, the ground the explorer walks on

const SAND = [0x2c2630, 0x463c48, 0x645664, 0x847484, 0xa898a4, 0xccbec4];   // Angkor's grey-pink sandstone
const WALL = [0x2a2624, 0x423a36, 0x5e544c, 0x7c6e64, 0x9c8c80];
const FLOOR = [0x26222c, 0x3c3644, 0x564e5e, 0x706678, 0x8c8294];
const NIGHT = [0x0a1430, 0x14285a, 0x28488a, 0x5078c0];
const FIRE = [0xb04000, 0xff8a20, 0xffd070, 0xfff4c0];
const WOOD = [0x1a100a, 0x3a2414, 0x5a3a20, 0x7a5432];

export const TEMPLE = { SAND, WALL, FLOOR, NIGHT, FIRE, WOOD };

/** the tones torchlight makes of the stone (without them the palette snap turns a warm pool grey)
 * @param {(ramps: number[][], lights: number[][], o: any) => number[][]} mixRamps */
export function templeLitRamps(mixRamps) {
  return mixRamps([WALL, SAND, FLOOR], [[1, 0.63, 0.16], [0.6, 0.38, 0.1]], { fill: [0.1, 0.11, 0.18], steps: 5 });
}

/** @param {number} W view width @param {number} H view height @param {number} P world period */
export function templePlan(W, H, P) {
  const ramps = { sand: SAND, wall: WALL, floor: FLOOR, night: NIGHT, fire: FIRE, wood: WOOD };
  const colors = [...new Set(Object.values(ramps).flat())];
  const planes = [
    { name: 'play', depth: 0, value: [18, 60] },
    { name: 'bg1', depth: 0.33, parallax: 0.75, value: [14, 52] },
    { name: 'bg2', depth: 0.67, parallax: 0.5, value: [10, 44] },
    { name: 'bg3', depth: 1, parallax: 0.25, value: [6, 34] },
  ];
  const layerW = (p) => Math.ceil(P * p) + W;   // the scene is W + P wide: a plane's box is P·p + W
  const shapes = [], lamps = [];
  let n = 0;
  /** a box in px of a plane, written as fractions of that plane's box */
  const box = (plane, p, x, y, w, h, rest) => {
    const lw = layerW(p);
    shapes.push({ id: `${plane}-${n++}`, plane, shape: { box: [x / lw, y / H, w / lw, h / H] }, ...rest });
  };
  const ell = (plane, p, x, y, w, h, rest) => {
    const lw = layerW(p);
    shapes.push({ id: `${plane}-${n++}`, plane, shape: { box: [x / lw, y / H, w / lw, h / H], kind: 'ellipse' }, ...rest });
  };
  const repeat = (p, period, fn) => { for (let x0 = -period; x0 < layerW(p) + period; x0 += period) fn(x0); };

  // bg3: the back wall and its windows (period P·0.25)
  box('bg3', 0.25, 0, 0, layerW(0.25), H, { role: 'mass', form: { kind: 'relief' },
    material: { ramp: 'wall', body: 2, pattern: { kind: 'courses', cell: 0.06 }, cast: 'none' } });
  repeat(0.25, P * 0.25, (x0) => {
    const wx = x0 + 44, wy = 34, ww = 40, wh = 56;
    box('bg3', 0.25, wx - 4, wy - 6, ww + 8, 6, { role: 'mass', form: { kind: 'plane', pitch: 70 }, material: { ramp: 'wall', body: 3, cast: 'none' } });
    box('bg3', 0.25, wx, wy, ww, wh, { role: 'opening', form: { kind: 'flat' }, material: { ramp: 'night', body: 2, emis: 60, cast: 'none' } });
    for (let b = 0; b < 5; b++) {
      box('bg3', 0.25, wx + 3 + b * 8, wy, 4, wh, { role: 'mass', form: { kind: 'round', of: 'cylinder' }, material: { ramp: 'wall', body: 3, pattern: { kind: 'courses', cell: 0.02 }, cast: 'none' } });
    }
    const tx = x0 + 106;   // a torch on a bracket in each bay, low enough to show on a short stage
    box('bg3', 0.25, tx - 3, 92, 7, 3, { role: 'mass', form: { kind: 'flat' }, material: { ramp: 'wood', body: 3, cast: 'none' } });
    box('bg3', 0.25, tx - 1, 84, 3, 10, { role: 'mass', form: { kind: 'flat' }, material: { ramp: 'wood', body: 2, cast: 'none' } });
    ell('bg3', 0.25, tx - 3, 75, 7, 10, { role: 'light', form: { kind: 'flat' }, material: { ramp: 'fire', body: 2, emis: 120, cast: 'none' } });
    lamps.push({ x: tx / layerW(0.25), y: 80 / H, plane: 'bg3', color: 0xff9a30, radius: 0.5 });
    box('bg3', 0.25, wx - 4, wy + wh, ww + 8, 5, { role: 'mass', form: { kind: 'plane', pitch: 60 }, material: { ramp: 'wall', body: 3, cast: 'none' } });
  });

  // bg2: columns (period P·0.5, two per period)
  repeat(0.5, P * 0.25, (x0) => {
    const cx = x0 + 20;
    box('bg2', 0.5, cx, 18, 22, 118, { role: 'mass', form: { kind: 'round', of: 'cylinder' }, material: { ramp: 'sand', body: 2, pattern: { kind: 'courses', cell: 0.05 }, wear: 0.3, cast: 'none' } });
    box('bg2', 0.5, cx - 5, 10, 32, 9, { role: 'mass', form: { kind: 'plane', pitch: 50 }, material: { ramp: 'sand', body: 3, cast: 'none' } });
    box('bg2', 0.5, cx - 4, 128, 30, 8, { role: 'mass', form: { kind: 'plane', pitch: 40 }, material: { ramp: 'sand', body: 2, cast: 'none' } });
  });
  box('bg2', 0.5, 0, 0, layerW(0.5), 10, { role: 'mass', form: { kind: 'plane', pitch: -60 }, material: { ramp: 'sand', body: 1, pattern: { kind: 'courses', cell: 0.05 }, cast: 'none' } });

  // bg1: rubble on the floor (period P·0.75)
  repeat(0.75, P * 0.375, (x0) => {
    ell('bg1', 0.75, x0 + 30, 126, 34, 14, { role: 'mass', form: { kind: 'relief' }, material: { ramp: 'sand', body: 2, pattern: { kind: 'clumps', cell: 0.04 }, cast: 'none' } });
    box('bg1', 0.75, x0 + 150, 122, 18, 14, { role: 'mass', form: { kind: 'relief' }, material: { ramp: 'sand', body: 3, pattern: { kind: 'courses', cell: 0.05 }, cast: 'none' } });
  });

  // play: the floor
  box('play', 1, 0, H - 15, layerW(1), 15, { role: 'mass', form: { kind: 'plane', pitch: 75 },
    material: { ramp: 'floor', body: 2, pattern: { kind: 'courses', cell: 0.08 }, cast: 'slab' } });

  return {
    version: 1, size: [W, H], scene: [W + P, H], start: [0, 1], seed: 5, tones: 'local',
    source: { kind: 'brief' },
    palette: { colors, ramps },
    planes,
    shapes,
    light: {
      key: { azimuth: 140, elevation: 35, behind: false, color: 0xa8c0ff, intensity: 0.9 },
      fill: { near: 0.46, far: 0.5 },
      haze: { color: 0x1c2038, from: 0.15, to: 0.45 },
      lamps,
      mirrors: [],
    },
    motion: [],
    regions: [],
  };
}
