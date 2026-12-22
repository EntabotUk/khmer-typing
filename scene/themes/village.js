// Lesson 2 scene: a rural Cambodian village at sunrise, sugar palms and rice paddies, with Angkor Wat appearing across
// its moat for part of the walk. All silhouettes against a burning sky. The temple outline is traced from a reference
// silhouette, the palm crowns from a reference photo.
//
// A plan for world/blockout.js (see scene/engine). Sizes here are frame px; makePlan turns them into fractions.

/** world px the village walk runs before it repeats */
export const VILLAGE_PERIOD = 6144;

function makePlan({ W, H, P = 256, seed = 1, ramps, planes, light, build }) {
  const shapes = [], lamps = [];
  let n = 0;
  const parOf = Object.fromEntries(planes.map((p) => [p.name, p.parallax ?? 1]));
  // Everything on a scrolling plane is placed in 0..loop and drawn again one loop over, so the end of the walk is the
  // picture at its start and the wrap cannot be seen. lw is that loop; the sky stands still and is one view wide.
  const lw = (plane) => (plane === 'sky' ? W : P * (parOf[plane] ?? 1));
  const full = (plane) => (plane === 'sky' ? W : lw(plane) + W);
  const put = (plane, x0, x1, make) => {
    const L = full(plane), loop = lw(plane);
    for (const d of plane === 'sky' ? [0] : [-loop, 0, loop]) if (x1 + d > 0 && x0 + d < L) shapes.push({ id: `${plane}-${n++}`, plane, ...make(d, L) });
  };
  const add = (kind) => (plane, x, y, w, h, rest) => {
    put(plane, x, x + w, (d, L) => ({ shape: { box: [(x + d) / L, y / H, w / L, h / H], ...(kind ? { kind } : {}) }, ...rest }));
  };
  const outline = (plane, pts, rest) => { const xs = pts.map((p) => p[0]); put(plane, Math.min(...xs), Math.max(...xs), (d, L) => ({ shape: { outline: pts.map(([x, y]) => [(x + d) / L, y / H]) }, ...rest })); };
  const lamp = (plane, x, y, color, radius) => lamps.push({ x: x / full(plane), y: y / H, plane, color, radius });
  const api = { box: add(null), ell: add('ellipse'), outline, lamp, lw, W, H, P };
  build(api);
  const colors = [...new Set(Object.values(ramps).flat())];
  return { version: 1, size: [W, H], scene: [W + P, H], start: [0, 1], seed, tones: 'local', source: { kind: 'brief' },
    palette: { colors, ramps }, planes, shapes, light: { ...light, lamps, mirrors: [] }, motion: [], regions: [] };
}
const M = (ramp, body, extra = {}) => ({ ramp, body, cast: 'none', ...extra });

// 2. Temple in the distance: Angkor at sunrise. Five lotus towers and sugar palms against a burning sky, all mirrored
// in the moat; the explorer walks the causeway in front.
// live: collects the things that move (village-life.js draws them), which are then not baked
export function villagePlan(W, H, P = VILLAGE_PERIOD, live = null) {
  const ramps = {
    sky: [0x2a1a26, 0x4e2a30, 0x8a4434, 0xc4683a, 0xe8964a, 0xf6c060, 0xfce49a],
    cloud: [0x2e1a22, 0x4e2a2c, 0x7c3e34, 0xb45c3c, 0xe48a4e],
    sun: [0xfff0b0, 0xfffce8],
    temple: [0x0e060a, 0x1a0c12, 0x2a161a, 0x3e2222],
    palm: [0x0e0608, 0x1a0e10, 0x2a1618],
    water: [0x2a1820, 0x5a3030, 0x9a5438, 0xd88c48, 0xf4bc64],
    refl: [0x1c0e14, 0x2a161a, 0x3c2020],
    glint: [0xf8c870, 0xfff0c0],
    lily: [0x10180c, 0x1e2c14, 0x34441c, 0x4e5c28],
    rice: [0x1a200e, 0x2e3a16, 0x46561e, 0x627028, 0x828a36],
    jungle: [0x52282a, 0x66322e, 0x7c4032, 0x944e36],
    stone: [0x2a1a16, 0x48302a, 0x6c4a3a, 0x94684c, 0xb88a5e],
  };
  const HZ = 98;
  // the loop is long (VILLAGE_PERIOD px of walking): the temple shows across the moat for about half of it, the
  // rest is village, palms and rice fields. TEMPLE is its place on the far plane (bg3, a quarter speed): it comes into
  // view about 700 px into the walk and stays until about 3200.
  const TEMPLE = 730;   // the horizon / far bank: where the temple stands and the water starts
  const j = (k, m) => ((k * 2654435761) >>> 0) % m;
  return makePlan({ W, H, P, seed: 22, ramps, planes: [
    { name: 'play', depth: 0, value: [14, 60] },
    { name: 'bg1', depth: 0.33, parallax: 0.75, value: [10, 50] },
    { name: 'bg2', depth: 0.6, parallax: 0.5, value: [6, 60] },
    { name: 'bg3', depth: 0.85, parallax: 0.25, value: [8, 75] },
    { name: 'sky', depth: 1, parallax: 1e-6, value: [20, 96] },   // it stands still (the engine reads a parallax of 0 as its default 0.05, which would slide the sun along and make it jump at the loop)
  ], light: {
    key: { azimuth: 95, elevation: 12, behind: true, color: 0xffb060, intensity: 1.0 }, fill: { near: 0.4, far: 0.5 }, haze: { color: 0xc06a3c, from: 0.05, to: 0.22 } },
  build({ box, ell, outline, lw }) {
    const sil = (ramp, body) => ({ role: 'mass', form: { kind: 'flat' }, material: M(ramp, body) });
    // a shape and its mirror image below the line ly, in the reflection ramp, a little shorter (ripples)
    const mirrored = (plane, pts, ramp, body, ly) => {
      outline(plane, pts, sil(ramp, body));
      outline(plane, pts.map(([x, y]) => [x + (j(Math.round(y), 3) - 1), ly + (ly - y) * 0.9]), sil('refl', 1));
    };
    // ---- sky: bands from a dusky top down to a burning horizon, a halo round the sun, cloud banks lit from below
    const SUNX = Math.round(W * 0.58), SKYX = Math.round(W * 0.76), SUNY = HZ - 14;
    const skyBands = [[0, 18, 0, 0], [18, 14, 1, 0], [32, 14, 2, 10], [46, 14, 3, 25], [60, 14, 4, 45], [74, 12, 5, 70], [86, HZ - 86 + 2, 6, 95]];
    for (const [y, h, b, e] of skyBands) box('sky', 0, y, W, h, { role: 'mass', form: { kind: 'flat' }, material: M('sky', b, { emis: e }) });
    for (const [r, b, e] of [[110, 5, 80], [70, 6, 110], [40, 6, 140]]) ell('sky', SKYX - r * 1.4, SUNY - r * 0.55, r * 2.8, r * 1.1, { role: 'light', form: { kind: 'flat' }, material: M('sky', b, { emis: e }) });
    for (let i = 0; i < 12; i++) {
      const x = j(i * 5 + 1, W + 80) - 40, y = 6 + j(i * 3 + 2, 58), w = 60 + j(i, 110), h = 4 + j(i + 9, 6);
      const lit = y > 40 ? 4 : y > 22 ? 3 : 1;
      if (live) { live.clouds.push([x, y, w, h, lit]); continue; }
      ell('sky', x, y, w, h, { role: 'mass', form: { kind: 'flat' }, material: M('cloud', Math.max(0, lit - 1), { emis: lit * 12 }) });
      ell('sky', x + 6, y + h * 0.55, w - 12, 2, { role: 'mass', form: { kind: 'flat' }, material: M('cloud', lit, { emis: 20 + lit * 15 }) });
    }
    ell('sky', SKYX - 13, SUNY - 9, 26, 18, { role: 'light', form: { kind: 'flat' }, material: M('sun', 1, { emis: 160 }) });
    // ---- bg3: the moat (the sky again, brightest at the far bank), the temple, far palms, all mirrored
    const L3 = lw('bg3');
    const bands = [[HZ, 3, 4, 90], [HZ + 3, 4, 3, 60], [HZ + 7, 6, 3, 35], [HZ + 13, 8, 2, 15], [HZ + 21, 40, 1, 0]];
    for (const [y, h, b, e] of bands) box('bg3', 0, y, L3, h, { role: 'mass', form: { kind: 'flat' }, material: M('water', b, { emis: e }) });
    if (!live) for (let k = 0; k < 8; k++) {   // the sun's path on the water: short bright strokes, narrowing toward us
      const w = 18 - k * 1.5 + j(k, 5);
      box('bg3', SUNX - w / 2 + (j(k * 3, 5) - 2), HZ + 2 + k * 3, w, 1, { role: 'light', form: { kind: 'flat' }, material: M('glint', k < 3 ? 1 : 0, { emis: 110 - k * 10 }) });
    }
    box('bg3', 0, HZ - 2, L3, 3, sil('temple', 0));   // the far bank
    // ---- sugar palms, traced from the reference photo: a round spiky fan crown, a hanging knot of old fronds, a bare trunk
    const CROWN_NEAR = [
      '.........#..#.........',
      '.....#.#######.#......',
      '...#.###########.#....',
      '..#################...',
      '.###################..',
      '#####################.',
      '.####################.',
      '###.###########.####.#',
      '#...##.#######..##..##',
      '....#...#####.#...#...',
      '.......#.###.#........',
      '..........#...........',
      '.........###..........',
      '........#####.........',
      '........#####.........',
      '.........###..........',
    ];
    const CROWN_FAR = [
      '....#..#....',
      '..########..',
      '.##########.',
      '############',
      '#.########.#',
      '...#.##.#...',
      '.....##.....',
      '....####....',
      '.....##.....',
    ];
    const sprite = (plane, mask, x0, y0, mat, flip) => mask.forEach((row, y) => {
      const r = flip ? [...row].reverse().join('') : row;
      for (const m of r.matchAll(/#+/g)) box(plane, x0 + m.index, y0 + y, m[0].length, 1, mat);
    });
    const palmMat = { role: 'mass', form: { kind: 'flat' }, material: M('palm', 0) };
    const palm = (plane, x, base, h, near, lean, flip) => {
      if (near && live) { live.palms.push([x, base, h, lean, flip]); live.crown = CROWN_NEAR; return; }
      const mask = near ? CROWN_NEAR : CROWN_FAR, cw = mask[0].length, top = base - h;
      const tw = near ? 2 : 1;
      for (let y = top + mask.length - 2; y < base; y++) {   // the trunk, leaning a pixel or two over its height
        const f = (y - top) / h, dx = Math.round(lean * (1 - f));
        box(plane, x + dx, y, f > 0.75 && near ? tw + 1 : tw, 1, palmMat);
      }
      sprite(plane, mask, x + Math.round(lean) - Math.floor(cw / 2) + (near ? 1 : 0), top, palmMat, flip);
    };
    // ---- bg3: the far jungle, a hazy canopy line on both sides of the temple, with palms standing out of it
    const L3b = lw('bg3');
    const jungleMat = { role: 'mass', form: { kind: 'flat' }, material: M('jungle', 1) };
    const jungleRefl = { role: 'mass', form: { kind: 'flat' }, material: M('jungle', 0) };
    for (let x = 0; x < L3b; x++) {
      if (Math.abs(x - TEMPLE) < 84) continue;   // the temple stands there
      const h = Math.round(6 + 2.5 * Math.sin(x * 0.09) + 1.5 * Math.abs(Math.sin(x * 0.37 + 1)) * 2 + Math.abs(Math.sin(x * 0.9 + 2)) + j(Math.floor(x / 7), 2));
      box('bg3', x, HZ - h, 1, h, jungleMat);
      box('bg3', x, HZ, 1, Math.max(1, Math.round(h * 0.4)), jungleRefl);
    }
    for (let k = 0; k < 60; k++) {   // taller crowns of big trees, here and there
      const x = j(k * 13 + 5, L3b), w = 20 + j(k, 20), h = 5 + j(k * 3, 5);
      if (Math.abs(x - TEMPLE) < 100) continue;
      ell('bg3', x, HZ - 7 - h, w, h * 2, jungleMat);
      ell('bg3', x + w * 0.25, HZ - 9 - h, w * 0.5, h, jungleMat);
    }
    for (let k = 0; k < 40; k++) {   // far palms above the canopy
      const x = j(k * 29 + 7, L3b);
      if (Math.abs(x - TEMPLE) < 95) continue;
      palm('bg3', x, HZ - 4, 20 + j(k * 5, 12), false, j(k, 3) - 1, k % 2 === 1);
    }
    {
      // Angkor Wat, traced pixel for pixel from the reference silhouette (scaled to 170 px wide), standing on the far
      // bank, with its reflection below: rows mirrored, squashed a little and nudged sideways for ripples.
      const MASK = ["....................................................................................##....................................................................................", "....................................................................................##....................................................................................", "...................................................................................####...................................................................................", "...................................................................................####...................................................................................", "..................................................................................######..................................................................................", "..................................................................................#####...................................................................................", "..................................................................................######..................................................................................", "..................................................................................######..................................................................................", ".................................................................................########.................................................................................", ".................................................................##..............########...............#.................................................................", ".................................................................##.............##########.............##.................................................................", "................................................................###.............##########.............###................................................................", "................................................................###.............##########.............###................................................................", "................................................................####...........############...........####................................................................", "...............................................................#####...........############...........####................................................................", "...............................................................#####............##########............#####...............................................................", "...............................................................######...........##########...........######...............................................................", "...............................................................######..........############..........######...............................................................", "..............................................................#######..........############..........#######..............................................................", "..............................................................#######.........#.##########...........#######..............................................................", "..............................................................########........#.##########.#.........#######..............................................................", ".............................................................#########........##############........#########.............................................................", "..............................................................########........##############........########..............................................................", "..............................................................########.......###############.#......########..............................................................", "..............................................#..............#########.......#################......#########...............#.............................................", "...........................................#######...........#########.......#################......#########.............####............................................", "...........................................#######............########.#.....#################......########............########..........................................", "..........................................########..........########################################.#######.#..........########..........................................", "..........................................########..........##################################################..........########..........................................", "..........................................########..........##################################################..........########..........................................", "..........................................########..........##################################################..........########..........................................", "..........................................########...........################################################...........########..........................................", "..........................................########...........################################################...........########..........................................", "..........................................########..........##################################################..........########..........................................", ".........................................#####################################################################........##########.#........................................", ".........................................#########################################################################################........................................", ".........................................#########################################################################################........................................", ".........................................#########################################################################################........................................", ".........................................########################################################################################.........................................", ".........................................########################################################################################.........................................", ".........................................########################################################################################.........................................", ".......#########.........................########################################################################################.........................#########.......", ".......#########.........................########################################################################################.........................#########.......", ".......#########.........................########################################################################################.........................#########.......", "......###########........................########################################################################################.........................#########.......", ".....################################################################################################################################################################.....", ".....################################################################################################################################################################.....", ".....################################################################################################################################################################.....", ".....################################################################################################################################################################.....", ".....#.############################################################################################################################################################.#.....", ".....#.############################################################################################################################################################.......", ".....#.############################################################################################################################################################.......", ".....#.############################################################################################################################################################.#.....", "....##################################################################################################################################################################....", "....##################################################################################################################################################################....", ".....################################################################################################################################################################.....", "....#################################################################################################################################################################.....", "##########################################################################################################################################################################", "##########################################################################################################################################################################"];
      const X0 = TEMPLE - 85, Y0 = HZ - MASK.length;
      const dark = { role: 'mass', form: { kind: 'flat' }, material: M('temple', 0) };
      const refl = { role: 'mass', form: { kind: 'flat' }, material: M('refl', 1) };
      MASK.forEach((row, y) => {
        const up = MASK.length - y, ry = HZ + Math.floor(up * 0.9) - 1, dx = (up % 7 === 3) ? 1 : (up % 7 === 6 ? -1 : 0);
        for (const m of row.matchAll(/#+/g)) {
          box('bg3', X0 + m.index, Y0 + y, m[0].length, 1, dark);
          if (up % 10 !== 5) box('bg3', X0 + m.index + dx, ry, m[0].length, 1, refl);
        }
      });
    }
    // ---- bg2: the rice field on the near bank, and tall sugar palms standing in it
    const L2 = lw('bg2'), FIELD = HZ + 11;
    box('bg2', 0, FIELD, L2, 8, { role: 'mass', form: { kind: 'flat' }, material: M('rice', 2) });
    for (let x = 0; x < L2; x += 3) box('bg2', x + j(x, 2), FIELD + 2 + j(x * 5, 5), 1, 1, { role: 'mass', form: { kind: 'flat' }, material: M('rice', 3 + j(x, 2)) });
    box('bg2', 0, FIELD + 7, L2, 1, { role: 'mass', form: { kind: 'flat' }, material: M('rice', 1) });
    box('bg2', 0, FIELD, L2, 1, { role: 'mass', form: { kind: 'flat' }, material: M('rice', 0) });
    for (let x = 0; x < L2; x += 2) box('bg2', x, FIELD - (j(x, 3) === 0 ? 1 : 0), 1, 2 + j(x * 7, 3), { role: 'mass', form: { kind: 'flat' }, material: M('rice', 2 + j(x, 2)) });
    // tall sugar palms along the field, in loose groups
    for (let g = 0, x = 6; x < L2 - 20; g++) {
      const n = 1 + j(g, 4);
      for (let k = 0; k < n && x < L2 - 20; k++, x += 18 + j(g * 7 + k, 22)) palm('bg2', x, FIELD + 4, 64 + j(g * 3 + k, 40), true, j(k + g, 5) - 2, (g + k) % 2 === 0);
      x += 60 + j(g * 11, 160);
    }
    // ---- the village: wooden houses on stilts with steep flared roofs, big shade trees, haystacks, fences.
    // Kept to the stretches where the temple is out of sight (bg2 moves twice as fast as the temple's plane).
    const dark = { role: 'mass', form: { kind: 'flat' }, material: M('palm', 0) };
    const glow = { role: 'light', form: { kind: 'flat' }, material: M('glint', 0, { emis: 80 }) };
    const ground = FIELD + 4;
    const house = (x, w, flip, lit) => {   // x = left edge; w = 22..34
      live?.houses.push([x, w, lit, ground]);
      const floor = ground - 9, wallTop = floor - 9, roofTop = wallTop - Math.round(w * 0.5);
      for (const px of [1, Math.round(w / 2) - 1, w - 3]) box('bg2', x + px, floor, 2, ground - floor, dark);   // stilts
      box('bg2', x - 1, floor, w + 2, 2, dark);                                                            // the floor
      box('bg2', x + 1, wallTop, w - 2, floor - wallTop, dark);                                              // walls
      outline('bg2', [[x - 4, wallTop + 2], [x - 2, wallTop], [x + w / 2 - 2, roofTop + 1], [x + w / 2, roofTop - 3], [x + w / 2 + 2, roofTop + 1], [x + w + 2, wallTop], [x + w + 4, wallTop + 2], [x + w / 2, wallTop - 1]], dark);
      box('bg2', x - 4, wallTop, w + 8, 2, dark);                                                            // the eaves
      const lx = flip ? x + w - 1 : x - 5;                                                                    // the ladder
      for (let y = floor + 1; y < ground; y += 2) box('bg2', lx, y, 4, 1, dark);
      if (lit) box('bg2', x + Math.round(w * 0.3), wallTop + 3, 3, 2, glow);                                  // a lamp in a window
      else box('bg2', x + Math.round(w * 0.3), wallTop + 3, 3, 3, { role: 'mass', form: { kind: 'flat' }, material: M('water', 3, { emis: 30 }) });
    };
    const shadeTree = (x, h, w) => {   // a big rain tree: a bare trunk forking into a wide round crown
      box('bg2', x, ground - h, 3, h, dark);
      outline('bg2', [[x, ground - h * 0.6], [x - w * 0.25, ground - h * 0.85], [x - w * 0.25 + 2, ground - h * 0.85], [x + 2, ground - h * 0.62]], dark);
      for (const [dx, dy, ew, eh] of [[-0.5, -1.05, 0.55, 0.32], [-0.1, -1.2, 0.6, 0.35], [0.25, -1.08, 0.5, 0.3], [-0.35, -0.92, 0.9, 0.22]])
        ell('bg2', x + dx * w, ground + dy * h, ew * w, eh * h, dark);
    };
    const haystack = (x) => {
      outline('bg2', [[x, ground], [x + 1, ground - 6], [x + 4, ground - 10], [x + 6, ground - 12], [x + 8, ground - 10], [x + 11, ground - 6], [x + 12, ground]], dark);
      box('bg2', x + 6, ground - 15, 1, 3, dark);
    };
    const fence = (x, n) => { for (let k = 0; k < n; k++) box('bg2', x + k * 4, ground - 4, 1, 4, dark); box('bg2', x, ground - 3, n * 4 - 3, 1, dark); };
    const hm = (n, m) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) % m; };
    const village = (x0, x1, seed) => {
      for (let x = x0, k = 0; x < x1; k++) {
        const r = (m, s2 = 0) => hm(seed * 1000 + k * 17 + s2, m), pick = r(10);
        if (pick < 4) { const w = 22 + r(12, 1); house(x, w, r(2, 2) === 1, r(3, 3) === 0); x += w + 6 + r(20, 4); }
        else if (pick < 7) { shadeTree(x + 18, 44 + r(20, 5), 34 + r(18, 6)); x += 42 + r(24, 7); }
        else if (pick < 8) { haystack(x); if (r(2, 8)) haystack(x + 10); x += 24 + r(10, 9); }
        else { fence(x, 4 + r(6, 10)); x += 28 + r(14, 11); }
      }
    };
    village(120, 520, 1);
    village(2560, 3000, 2);
    for (const x of [700, 2300]) shadeTree(x, 50 + j(x, 14), 40 + j(x * 3, 12));   // lone trees between
    // ---- bg1: the flooded paddy in front: sky-coloured water, rows of young rice, low dikes, the sun's glint
    const L1 = lw('bg1'), PAD = HZ + 19;
    const padBands = [[PAD, 3, 4, 60], [PAD + 3, 5, 3, 40], [PAD + 8, 30, 2, 15]];
    for (const [y, h, b, e] of padBands) box('bg1', 0, y, L1, h, { role: 'mass', form: { kind: 'flat' }, material: M('water', b, { emis: e }) });
    if (!live) for (let k = 0; k < 6; k++) {
      const w = 16 - k * 2 + j(k, 4), x0 = 0;
      box('bg1', SUNX - w / 2 + j(k * 7, 3) - 1, PAD + 1 + k * 2, w, 1, { role: 'light', form: { kind: 'flat' }, material: M('glint', k < 2 ? 1 : 0, { emis: 90 - k * 12 }) });
    }
        for (let r = 0; r < 3; r++) {
      const y = PAD + 3 + r * 5;
      for (let x = (r % 2) * 5 + j(r, 3); x < L1; x += 9 + j(x + r, 12)) box('bg1', x, y - (r > 1 ? 1 : 0), 1, r > 1 ? 2 : 1, { role: 'mass', form: { kind: 'flat' }, material: M('rice', 1 + j(x * 3 + r, 3)) });
    }
    // ---- play: the causeway
    box('play', 0, H - 15, lw('play'), 15, { role: 'mass', form: { kind: 'plane', pitch: 75 }, material: { ramp: 'stone', body: 2, pattern: { kind: 'courses', cell: 0.07 }, cast: 'slab' } });
    box('play', 0, H - 17, lw('play'), 2, { role: 'mass', form: { kind: 'flat' }, material: { ramp: 'stone', body: 3, cast: 'slab' } });
  } });
}
