// The enemies' artwork: one small animated figure per kind, drawn in rest space (u forward, v up from the ground, in
// frame px; every enemy looks left, toward the explorer). Each stays under 32 px tall, so its word always clears it.
//   def.parts   part name → its material         def.draw(D, t)   puts the shapes, back to front
//   def.w       width of its shadow (0: none)    def.air          floats: the shadow is small and faint
import { rampFrom } from './engine/pixelcore.js';

export const R = {
  stone: rampFrom([0x2a2420, 0x4a4038, 0x6e6254, 0x968872, 0xbcae94, 0xe0d4b8], 7),
  moss: rampFrom([0x1c2a12, 0x34501e, 0x56782e, 0x80a444], 5),
  glow: rampFrom([0x803000, 0xff9020, 0xffd060, 0xfff4c0], 4),
  bone: rampFrom([0x4a3a34, 0x96846c, 0xd6c8a6, 0xfff6dc], 5),
  brown: rampFrom([0x22120c, 0x4a2a1a, 0x7a4a2c, 0xa87044, 0xd09c68], 6),
  pink: rampFrom([0x5a2430, 0xa85058, 0xe08c88, 0xffc4b4], 4),
  red: rampFrom([0x3a0c12, 0x7c1a1c, 0xc03626, 0xec6a3a, 0xffae70], 6),
  gold: rampFrom([0x4a2a08, 0x8c5a12, 0xcc9424, 0xf4c84c, 0xfff0a0], 6),
  green: rampFrom([0x0e2614, 0x1e4c22, 0x3c7e30, 0x70b040, 0xb4dc68], 6),
  teal: rampFrom([0x08262c, 0x12505a, 0x1f8488, 0x4cbcae, 0xa4ecd0], 6),
  blue: rampFrom([0x0c1434, 0x1c306c, 0x3458a8, 0x6090dc, 0xb0d0fc], 6),
  purple: rampFrom([0x1c0c2c, 0x40205c, 0x6c3c90, 0x9c68c0, 0xd4a8ec], 6),
  white: rampFrom([0x54506c, 0x8c88a4, 0xc4c2d4, 0xf0eef4, 0xffffff], 5),
  clay: rampFrom([0x34140c, 0x6c2c18, 0xa84c28, 0xd87c44, 0xf4b47c], 6),
  straw: rampFrom([0x4c3410, 0x8c6820, 0xc89c3c, 0xecc868, 0xfff0b0], 6),
  dark: rampFrom([0x08080e, 0x18161f, 0x302c3c, 0x504a60, 0x7c7490], 5),
};
const S = Math.sin, C = Math.cos, up = (x) => Math.max(0, x), abs = Math.abs;
const m = (ramp, more) => ({ ramp, ...more }), far = (ramp) => ({ ramp, dim: 1 });
const YEL = R.glow[2], HOT = R.glow[3], INK = 0x0a0806, CYAN = 0x8cfff0;

/** four legs trotting on the spot */
const legs = (D, q, y, x0, x1, r, near, far_, k = 2.5) => {
  D.c(far_, x0 + 1.5, y, x0 + 1.5 + S(q + 3.1) * k, up(C(q + 3.1)) * 1.6 + r, r + 0.5, r); D.c(far_, x1 + 1.5, y, x1 + 1.5 + S(q) * k, up(C(q)) * 1.6 + r, r + 0.5, r);
  return () => { D.c(near, x0, y, x0 + S(q) * k, up(C(q)) * 1.6 + r, r + 0.6, r); D.c(near, x1, y, x1 + S(q + 3.1) * k, up(C(q + 3.1)) * 1.6 + r, r + 0.6, r); };
};
/** an open eye with a dark slit, looking forward */
const eye = (D, u, v, c = HOT) => { D.dot(u, v, 3, 3, c); D.dot(u + 1, v - 0.5, 1, 2, INK); };

export const MOBS = {
  // ---- the jungle ------------------------------------------------------------------------------------------------
  boar: { w: 26, parts: { lf: far(R.brown), body: m(R.brown), mane: m(R.dark), ln: m(R.brown), head: m(R.brown), snout: m(R.pink), tusk: m(R.bone), ear: m(R.brown) }, draw(D, t) {
    const q = t * 9, b = abs(S(q)) * 1.2, near = legs(D, q, 8, -7, 5, 1.6, 'ln', 'lf');
    D.e('body', -1, 13 + b, 11.5, 7.6); near(); D.p('mane', [-11, 18 + b, -7, 24 + b, -4, 20.5 + b, 0, 26 + b, 2, 21 + b, 7, 25 + b, 7, 18 + b, -2, 18.5 + b]);
    D.e('head', 9, 13 + b, 6.5, 6); D.c('snout', 13, 10.5 + b, 15.5, 10 + b, 2.6, 2.4); D.p('ear', [5, 17 + b, 6, 23 + b, 9.5, 18 + b]); D.p('tusk', [11, 8 + b, 13.5, 8 + b, 15, 14 + b]);
    D.c('mane', -12, 15 + b, -15, 19 + b + S(q), 0.8, 0.6); eye(D, 9.5, 14 + b); } },
  frog: { w: 22, parts: { lf: far(R.red), body: m(R.red), belly: m(R.gold), ln: m(R.red), foot: m(R.blue), eyeb: m(R.red) }, draw(D, t) {
    const a = (t * 0.9) % 1, h = a < 0.45 ? S(a / 0.45 * 3.14) * 6 : 0, q = a > 0.45 ? S(t * 12) * 0.5 : 0, k = h * 0.6;
    D.c('lf', -4, 6 + h, -9 - k, 2 + h * 0.4, 3, 1.6); D.e('body', 0, 9 + h, 10, 7.4 + q); D.e('belly', 7, 5.6 + h, 3.6, 3.6 + q * 2); D.dot(-4, 13 + h, 2, 2, R.gold[3]); D.dot(-1, 14.6 + h, 1, 1, R.gold[3]); D.dot(-7, 10.6 + h, 2, 1, R.gold[3]);
    D.c('ln', -5, 6 + h, -8 - k, 3 + h * 0.3, 3.6, 1.8); D.c('foot', -8 - k, 1 + h * 0.3, -3 - k, 1 + h * 0.3, 1.2, 1); D.c('ln', 5, 6 + h, 7, 1.5 + h * 0.8, 1.6, 1.2); D.c('foot', 6, 1 + h * 0.8, 10, 1 + h * 0.8, 1.1, 0.9);
    D.e('eyeb', 5, 16.5 + h, 3.4, 3.4); eye(D, 6, 16 + h); D.dot(7, 10.5 + h, 5, 1, INK); } },
  snapper: { w: 16, parts: { leaf: m(R.green), stem: m(R.green), mouth: m(R.red), up: m(R.purple), lo: m(R.purple), tooth: m(R.bone), spot: m(R.pink) }, draw(D, t) {
    const o = 2.5 + 2.6 * up(S(t * 4)), x = S(t * 2) * 2, y = 17 + S(t * 4) * 1;
    D.p('leaf', [-1, 1, -13, 6 + S(t * 3), -10, 0]); D.p('leaf', [1, 1, 12, 7 - S(t * 3), 10, 0]); D.c('stem', 0, 0, -4, 7, 2.2, 1.8); D.c('stem', -4, 7, x - 2, y - 3, 1.8, 2);
    D.e('mouth', x + 3, y, 7, 4.5); D.e('lo', x + 1, y - o * 0.5 - 2, 9, 3.6, -0.18); D.e('up', x, y + o + 2, 9.5, 5.4, 0.2);
    for (let i = 0; i < 4; i++) { const u = x + 0.5 + i * 2.7; D.p('tooth', [u - 1.2, y + o - 0.4 + i * 0.3, u + 1.2, y + o - 0.4 + i * 0.3, u, y + o - 3.4 + i * 0.3]); }
    D.e('spot', x - 4, y + o + 4, 1.8, 1.3); D.e('spot', x + 1, y + o + 5.5, 1.5, 1.1); eye(D, x + 5, y + o + 3); } },
  monkey: { w: 18, parts: { tail: m(R.brown), af: far(R.brown), lf: far(R.brown), body: m(R.brown), belly: m(R.bone), ln: m(R.brown), head: m(R.brown), face: m(R.pink), ear: m(R.pink), an: m(R.brown), fruit: m(R.gold) }, draw(D, t) {
    const b = abs(S(t * 6)) * 3, w = S(t * 6), a = S(t * 12) * 1.5;
    D.c('tail', -5, 6 + b, -11, 9 + b, 1.2, 1); D.c('tail', -11, 9 + b, -12, 18 + b + w, 1, 1.2); D.c('af', 2, 15 + b, 9, 19 + b + a, 1.8, 1.6); D.c('lf', 1, 6 + b, 4, 1.4 + b * 0.6, 2.2, 1.6);
    D.e('body', -1, 10 + b, 5.6, 7); D.e('belly', 2, 9.5 + b, 3.2, 5); D.c('ln', -3, 6 + b, -2, 1.4 + b * 0.6, 2.6, 1.8); D.e('ear', -6, 21 + b, 2.4, 2.6); D.e('head', 0, 21 + b, 6.6, 6); D.e('face', 3, 20 + b, 4.4, 4.2);
    D.c('an', -2, 15 + b, -6, 22 + b + a, 2, 1.6); D.c('an', -6, 22 + b + a, -3, 27 + b * 0.4 + a, 1.6, 1.6); D.e('fruit', -2, 28.4 + b * 0.4 + a, 2.6, 2.2); D.dot(2, 21 + b, 2, 2, INK); D.dot(5, 21 + b, 1, 2, INK); D.dot(3, 17.6 + b, 3, 1, INK); } },
  beetle: { w: 28, parts: { lf: far(R.dark), body: m(R.dark), shell: m(R.blue, { finish: 'gloss' }), ln: m(R.dark), head: m(R.dark), horn: m(R.gold) }, draw(D, t) {
    const q = t * 10; for (const [i, u] of [-7, 0, 6].entries()) D.c('lf', u, 6, u + 2 + S(q + i * 2) * 2, 1, 1.2, 0.9);
    D.e('body', 0, 7, 12, 4.6); D.e('shell', -2.5, 11, 11.5, 8.6); D.e('head', 9, 9, 4.6, 4.4); D.c('horn', 11, 11, 15, 15, 1.8, 1.3); D.c('horn', 15, 15, 13.5, 21, 1.3, 0.7); D.c('horn', 6, 15, 10, 19, 1.4, 0.7);
    for (const [i, u] of [-6, 1, 7].entries()) D.c('ln', u, 5, u - 1 + S(q + i * 2 + 3) * 2, 0.8, 1.3, 1); for (let k = 0; k < 7; k++) D.dot(-6 + k, 18.6 - k * 1.5, 1, 1, R.blue[0]); eye(D, 10, 8.5); } },
  stump: { w: 24, parts: { root: m(R.brown), arm: far(R.brown), body: m(R.brown, { pattern: (u) => (abs(S(u * 1.25)) > 0.93 ? -1 : 0) }), ring: m(R.straw), moss: m(R.moss), leaf: m(R.green), an: m(R.brown) }, draw(D, t) {
    const w = S(t * 5), l = up(w) * 2, k = up(-w) * 2;
    D.c('arm', -7, 13, -13, 17 + w * 2, 1.8, 1.2); D.c('arm', -13, 17 + w * 2, -14, 22 + w * 2, 1.2, 0.8); D.c('root', -5, 5, -9, 1 + l, 3, 1.8); D.c('root', 5, 5, 8, 1 + k, 3, 1.8); D.c('root', 0, 4, 0, 1.4, 3, 2);
    D.p('body', [-8, 3, 8, 3, 7.5, 13, 8.5, 22, -8.5, 22, -7, 12]); D.e('ring', 0, 22, 8.6, 2.6); D.e('moss', -5, 20, 4, 2.2); D.c('leaf', -2, 23, -3, 27, 0.8, 0.8); D.e('leaf', -5, 28 + w * 0.5, 3, 1.5, 0.4); D.e('leaf', 0, 28.5 - w * 0.5, 3, 1.5, -0.5);
    D.c('an', 7, 13, 12, 11 - w * 2, 2, 1.4); D.c('an', 12, 11 - w * 2, 14, 15 - w * 2, 1.4, 0.8); D.dot(-3, 15, 3, 3, INK); D.dot(3, 15, 3, 3, INK); D.dot(-2, 15, 1, 2, YEL); D.dot(4, 15, 1, 2, YEL); D.dot(-2, 8.5, 7, 2, INK); D.dot(-1, 9.5, 1, 1, R.bone[3]); D.dot(3, 9.5, 1, 1, R.bone[3]); } },
  briar: { w: 40, parts: { back: far(R.green), vine: m(R.green), thorn: m(R.bone), bud: m(R.purple) }, draw(D, t) {
    const w = S(t * 2.5); for (let i = 0; i < 4; i++) { const u = -15 + i * 9, h = 9 + (i % 2) * 3 + S(t * 2.5 + i) * 0.8; D.c('back', u - 5, 1, u, h, 1.8, 1.6); D.c('back', u, h, u + 6, 2, 1.6, 1.8); D.p('thorn', [u - 2, h, u + 2, h, u + w * 0.4, h + 5]); }
    for (let i = 0; i < 4; i++) { const u = -17 + i * 10.5, h = 6 + ((i + 1) % 2) * 2; D.c('vine', u - 5, 0.5, u, h, 2, 1.8); D.c('vine', u, h, u + 6, 0.5, 1.8, 2); D.p('thorn', [u - 4, 5, u - 2, 3, u - 7, 7.5]); D.p('thorn', [u + 2, 6, u + 4, 4, u + 7, 9]); } D.e('bud', -8, 9, 2.6, 2.4); D.e('bud', 13, 8, 2.4, 2.2); } },
  // ---- the village -----------------------------------------------------------------------------------------------
  rooster: { w: 18, parts: { tail: m(R.teal), tail2: m(R.blue), leg: m(R.gold), body: m(R.white), wing: m(R.clay), neck: m(R.straw), comb: m(R.red), beak: m(R.gold) }, draw(D, t) {
    const q = t * 10, b = abs(S(q)) * 1, k = up(S(t * 3.3)) * 2.5, f = S(t * 20) * up(S(t * 3.3)) * 3;
    D.c('tail2', -7, 12 + b, -13, 19 + b, 2, 1.4); D.c('tail2', -13, 19 + b, -15, 12 + b, 1.4, 0.8); D.c('tail', -6, 13 + b, -10, 22 + b, 2.2, 1.6); D.c('tail', -10, 22 + b, -14, 18 + b, 1.6, 0.8);
    D.c('leg', -1, 7, -1 + S(q) * 3, 1 + up(C(q)) * 2, 1, 0.9); D.c('leg', 2, 7, 2 - S(q) * 3, 1 + up(-C(q)) * 2, 1, 0.9); D.e('body', -1, 11 + b, 8, 6, 0.2); D.c('neck', 4, 13 + b, 7 + k, 20 + b, 4, 3);
    D.e('wing', -3, 11.5 + b + f * 0.4, 5.4, 3.6, 0.25 + f * 0.12); D.e('comb', 5 + k, 25.5 + b, 1.6, 2); D.e('comb', 8 + k, 25.8 + b, 1.6, 2.2); D.e('neck', 7.5 + k, 21.5 + b, 3.6, 3.4); D.p('beak', [10 + k, 23 + b, 10 + k, 19.5 + b, 15 + k, 20.5 + b]); D.e('comb', 9.5 + k, 17.5 + b, 1.4, 2); D.dot(8 + k, 21.5 + b, 2, 2, INK); } },
  crab: { w: 26, parts: { lf: far(R.red), stalk: m(R.red), claw: m(R.red), body: m(R.red), belly: m(R.gold) }, draw(D, t) {
    const q = t * 10, x = S(t * 2.5) * 2, o = up(S(t * 5)) * 1.6;
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const u = s * (6 + i * 2.2), k = S(q + i * 2 + s) * 1.2; D.c('lf', x + s * 6, 7, x + u + s * 3, 7.5 - i, 1.2, 1); D.c('lf', x + u + s * 3, 7.5 - i, x + u + s * 4 + k, 0.8, 1, 0.7); }
    D.c('stalk', x - 3, 12, x - 3, 17, 1, 1); D.c('stalk', x + 4, 12, x + 4, 17, 1, 1); D.e('body', x, 9, 10, 5.6); D.e('belly', x + 1, 6, 6.5, 2.4);
    for (const s of [-1, 1]) { const u = x + s * 12, v = 17 + S(t * 5 + s) * 1.5; D.c('claw', x + s * 8, 10, u, v - 3, 1.6, 1.8); D.e('claw', u, v, 3.4, 3); D.c('claw', u - 1.5, v + 2, u - 2 - o * 0.5, v + 6, 1.6, 0.7); D.c('claw', u + 1.8, v + 2, u + 2 + o * 0.5, v + 5.4, 1.3, 0.6); }
    eye(D, x - 3, 18); eye(D, x + 4, 18); D.dot(x - 1, 9, 5, 1, INK); } },
  scarecrow: { w: 14, parts: { pole: m(R.brown), straw: m(R.straw), shirt: m(R.blue), patch: m(R.red), head: m(R.bone), hat: m(R.straw, { pattern: (u, v) => (abs(S(u * 1.1 + v)) > 0.9 ? -1 : 0) }) }, draw(D, t) {
    const h = abs(S(t * 5)) * 3, w = S(t * 5 + 1) * 2.5, l = S(t * 2.5) * 1;
    D.c('pole', 0, h, l * 0.4, 9 + h, 1.4, 1.4); D.p('straw', [-5, 7 + h, -4, 4 + h, -2, 7 + h, 0, 3.4 + h, 2, 7 + h, 4, 4 + h, 5, 7 + h, 4, 9 + h, -4, 9 + h]); D.c('straw', -12, 15 + h - w, -14, 14 + h - w * 1.4, 2, 1); D.c('straw', 12, 15 + h + w, 14, 14 + h + w * 1.4, 2, 1);
    D.c('shirt', 0, 15 + h, -10, 15.5 + h - w, 2.6, 2.2); D.c('shirt', 0, 15 + h, 10, 15.5 + h + w, 2.6, 2.2); D.p('shirt', [-5, 8 + h, 5, 8 + h, 4.5, 17 + h, -4.5, 17 + h]); D.e('patch', -1, 11.5 + h, 2, 1.8); D.e('head', l, 20.5 + h, 4.8, 4.4);
    D.p('hat', [-9 + l, 22.4 + h, 9 + l, 22.4 + h, l + 0.8, 28.8 + h, l - 0.8, 28.8 + h]); D.dot(l, 20.5 + h, 2, 2, INK); D.dot(l + 3, 20.5 + h, 2, 2, INK); D.dot(l, 17.6 + h, 5, 1, INK); D.dot(l + 1, 18.4 + h, 1, 1, INK); D.dot(l + 3, 18.4 + h, 1, 1, INK); } },
  calf: { w: 26, parts: { lf: far(R.dark), tail: m(R.dark), body: m(R.dark), ln: m(R.dark), horn: m(R.bone), head: m(R.dark), nose: m(R.pink), scarf: m(R.red, { pattern: (u, v) => ((Math.floor(u) + Math.floor(v)) & 1 ? 1 : 0) }) }, draw(D, t) {
    const q = t * 7, b = abs(S(q)) * 1, n = S(t * 3) * 1.2, near = legs(D, q, 9, -8, 4, 1.9, 'ln', 'lf', 2);
    D.c('tail', -11, 16 + b, -14, 9 + S(t * 6), 0.9, 1.4); D.e('body', -2, 14 + b, 11, 7); near(); D.c('scarf', 5, 20 + b, 8, 11 + b, 2.8, 2.6); D.c('horn', 7, 22 + b + n, 1, 25 + b + n, 1.8, 1.3); D.c('horn', 1, 25 + b + n, -4, 23.6 + b + n, 1.3, 0.6);
    D.e('head', 10, 18 + b + n, 5.6, 5, -0.5); D.e('nose', 13.5, 14.5 + b + n, 3, 2.6); D.c('body', 6, 20 + b + n, 3.5, 18 + b + n, 1.6, 1); eye(D, 10.5, 18.5 + b + n); D.dot(14, 15 + b + n, 1, 1, INK); } },
  jar: { w: 18, parts: { body: m(R.clay, { finish: 'gloss' }), band: m(R.gold), neck: m(R.clay), hole: m(R.dark, { flat: true, base: 0 }), lid: m(R.clay) }, draw(D, t) {
    const a = (t * 1.3) % 1, h = a < 0.5 ? S(a * 6.28) * 4 : 0, k = up(S(t * 8)) * 2.5, w = S(t * 8) * 0.12;
    D.e('body', 0, 10 + h, 9.5, 9.4); D.c('band', -7.6, 15 + h, 7.6, 15 + h, 1, 1); D.c('neck', -4, 19 + h, 4, 19 + h, 2, 2); D.c('hole', -4, 21.6 + h, 4, 21.6 + h, 1.4, 1.4); D.e('lid', w * 8, 23 + h + k, 6.4, 1.9, w); D.e('lid', w * 8, 25.4 + h + k, 1.8, 1.5);
    D.dot(-3, 21.6 + h, 2, 1, CYAN); D.dot(3, 21.6 + h, 2, 1, CYAN); D.p('hole', [-4, 12.5 + h, 0, 10.5 + h, -3, 9.5 + h]); D.p('hole', [7, 12.5 + h, 3, 10.5 + h, 6, 9.5 + h]); D.p('hole', [-3, 6.5 + h, 6, 6.5 + h, 4, 3.5 + h, -1, 3.5 + h]); D.dot(-2, 11 + h, 1, 1, YEL); D.dot(5, 11 + h, 1, 1, YEL); } },
  palmfruit: { w: 20, parts: { body: m(R.purple, { finish: 'gloss' }), cap: m(R.green), brow: m(R.dark), mouth: m(R.dark, { flat: true, base: 0 }), tooth: m(R.bone) }, draw(D, t) {
    const h = abs(S(t * 4.5)) * 4, a = S(t * 4.5) * 0.25; D.e('body', 0, 11 + h, 10.4, 10.2 - (h < 0.6 ? 0.8 : 0)); for (let i = -2; i <= 2; i++) D.e('cap', i * 3.4 + a * 6, 20.5 + h - abs(i) * 1.1, 3.4, 1.9, -i * 0.35); D.c('cap', a * 6, 21 + h, a * 10, 25 + h, 1.4, 1.2);
    D.p('mouth', [-4, 8 + h, 7, 8 + h, 5, 3.6 + h, -2, 3.6 + h]); D.p('tooth', [-2, 8 + h, 1, 8 + h, -0.5, 5.6 + h]); D.p('tooth', [3, 8 + h, 6, 8 + h, 4.5, 5.6 + h]); eye(D, -2, 12.5 + h); eye(D, 5, 12.5 + h); D.c('brow', -5, 17 + h, 0, 15 + h, 0.9, 0.9); D.c('brow', 8, 17 + h, 3.6, 15 + h, 0.9, 0.9); } },
  stakes: { w: 40, parts: { back: far(R.straw), rope: m(R.brown), pole: m(R.straw, { pattern: (u, v) => (abs(v - 5) < 0.6 ? -1 : 0) }), tip: m(R.bone) }, draw(D, t) {
    for (let i = 0; i < 5; i++) { const u = -17 + i * 8; D.c('back', u + 3, 0, u - 1, 12, 1.7, 1.5); D.p('tip', [u - 3, 11.4, u + 1, 12.4, u - 2.6, 16.4]); } D.c('rope', -20, 6, 20, 6.4 + S(t * 3) * 0.3, 1, 1);
    for (let i = 0; i < 5; i++) { const u = -16 + i * 8; D.c('pole', u - 2, 0, u + 3, 10, 1.9, 1.7); D.p('tip', [u + 1, 10.6, u + 5, 9.2, u + 5.4, 14.6]); } } },
  // ---- the causeway ---------------------------------------------------------------------------------------------
  golem: { w: 26, parts: { af: far(R.stone), lf: far(R.stone), ln: m(R.stone), body: m(R.stone, { pattern: (u, v) => (abs(v - 12) < 0.6 || abs(v - 17) < 0.6 ? -1 : 0) }), moss: m(R.moss), head: m(R.stone), an: m(R.stone) }, draw(D, t) {
    const s = S(t * 4), l = up(s) * 2, k = up(-s) * 2; D.c('af', -7, 18, -8 - s, 9, 3.4, 3); D.c('lf', -4, 8, -4, 3 + l, 3.2, 3.2); D.e('body', 0, 14, 10, 8); D.e('moss', -4, 20.4, 5, 2); D.e('head', 1, 24, 6.4, 5.4); D.c('head', -4, 27, 5, 27, 1.4, 1.4); D.c('ln', 4, 8, 4, 3 + k, 3.2, 3.2); D.c('an', 7, 18, 10 + s, 8 + k, 3.8, 3.4); D.dot(0, 23.5, 2, 2, YEL); D.dot(4, 23.5, 2, 2, HOT); D.dot(1, 15, 3, 3, R.glow[1]); D.dot(2, 16, 1, 1, HOT); } },
  lion: { w: 24, parts: { tail: m(R.stone), lf: far(R.stone), body: m(R.stone), mane: m(R.stone, { base: 3, pattern: (u, v) => (abs(S(u * 1.5) * S(v * 1.5)) > 0.55 ? -2 : 0) }), ln: m(R.stone), head: m(R.stone), jaw: m(R.red), tooth: m(R.bone), collar: m(R.gold) }, draw(D, t) {
    const a = S(t * 3), o = up(S(t * 3)) * 2.4, p = up(S(t * 6)) * 2; D.c('tail', -9, 6, -12, 14, 1.4, 1.3); D.e('tail', -12, 17 + a * 0.6, 2.4, 3.4); D.c('lf', 3, 12, 5, 2, 2.6, 2); D.e('body', -5, 7, 6.4, 6.4); D.c('body', -4, 8, 2, 15, 6, 6);
    D.c('ln', 4, 13, 7, 2.4 + p, 2.8, 2.1); D.c('ln', -4, 3, 1, 1.8, 2.6, 1.8); D.e('mane', 2, 21, 8.4, 8.2); D.c('collar', -1, 13.6, 7, 12.4, 1.2, 1.2); D.e('jaw', 8, 17.5 - o * 0.5, 4.4, 2.6); D.e('head', 6, 21.5 + o * 0.4, 6, 4.8); D.p('tooth', [9, 18.6 + o * 0.4, 11, 18.6 + o * 0.4, 10, 15.8 + o * 0.4]); D.e('mane', 6, 27 + o * 0.4, 3, 1.6); eye(D, 7, 22.5 + o * 0.4); D.dot(11.5, 22 + o * 0.4, 1, 1, INK); } },
  wisp: { w: 10, air: 1, parts: { out: m(R.blue), mid: m(R.teal), core: m(R.white) }, draw(D, t) {
    const y = 13 + S(t * 3) * 2, a = S(t * 9), b = S(t * 11 + 1); D.p('out', [-9, y - 1, -10 + a, y + 7, -5, y + 5, -4 + b, y + 13, 1, y + 8, 5 + a, y + 15, 7, y + 5, 10 + b, y + 8, 9, y - 1]); D.e('out', 0, y - 1, 9.4, 8); D.p('mid', [-5, y, -3 + b, y + 7, 0, y + 4, 3 + a, y + 9, 6, y]); D.e('mid', 0.5, y - 1.5, 6.8, 5.8); D.e('core', 1.5, y - 2.4, 4.4, 3.6);
    D.dot(0, y - 1.5, 2, 3, INK); D.dot(4, y - 1.5, 2, 3, INK); D.dot(2, y - 5, 2, 1, INK); D.dot(-7 + a, y - 8 - ((t * 7) % 4), 1, 1, CYAN); D.dot(6, y - 9 - ((t * 5) % 3), 1, 1, CYAN); } },
  naga: { w: 22, parts: { base: m(R.stone), hood: m(R.stone, { pattern: (u, v) => (abs(S(v * 1.3)) > 0.93 ? -1 : 0) }), side: far(R.stone), head: m(R.stone), gem: m(R.red), moss: m(R.moss) }, draw(D, t) {
    const s = S(t * 2.4) * 1.2, v = 23; D.c('base', -9, 2.6, 8, 2.6, 2.8, 2.8); D.c('base', -8, 6, 5, 6, 2.4, 2.4); D.p('hood', [-4, 6, 5, 6, 10 + s, 17, 8 + s, 25, -7 + s, 25, -9 + s, 17]);
    for (const [u, y] of [[-9, 20], [-6, 25], [10, 20], [7.5, 25]]) { D.e('side', u + s, y, 3, 3.4); D.dot(u + s + (u > 0 ? 1 : 0), y + 0.6, 1, 1, YEL); } D.e('head', 1 + s, v + 2, 5.4, 6); D.e('gem', 1 + s, v - 11, 2.2, 2.2); D.e('moss', -7, 7.6, 3.4, 1.5); D.dot(-2 + s, v + 4, 2, 2, YEL); D.dot(3 + s, v + 4, 2, 2, HOT); D.dot(1 + s, v - 0.5, 7, 3, INK); D.dot(-1 + s, v - 0.2, 1, 3, R.bone[3]); D.dot(3 + s, v - 0.2, 1, 3, R.bone[3]); } },
  block: { w: 22, parts: { top: m(R.stone, { base: 4 }), block: m(R.stone, { base: 3, pattern: (u, v) => (abs(v - 10) < 0.6 ? -1 : 0) }), moss: m(R.moss), edge: m(R.stone, { base: 2 }) }, draw(D, t) {
    const h = up(S(t * 6)) * up(S(t * 1.5)) * 2, g = S(t * 3), c = g > 0.3 ? HOT : g > -0.4 ? YEL : R.glow[1]; D.p('block', [-11, h, 11, h, 11, 21 + h, -11, 21 + h]); D.p('top', [-12, 20 + h, 12, 20 + h, 12, 23 + h, -12, 23 + h]); D.p('edge', [-12, h, 12, h, 12, 2.4 + h, -12, 2.4 + h]); D.p('moss', [-12, 23.6 + h, 1, 23.6 + h, -3, 20 + h, -6, 21 + h, -8, 17 + h, -12, 18 + h]);
    D.dot(-4, 13.6 + h, 3, 2, c); D.dot(4, 13.6 + h, 3, 2, c); D.dot(0, 6 + h, 11, 3, INK); for (const u of [-4, -1, 2]) D.dot(u + 1, 6.6 + h, 2, 2, c); } },
  croc: { w: 44, parts: { lf: far(R.green), tail: m(R.green), body: m(R.green), belly: m(R.straw), ridge: m(R.teal), jaw: m(R.straw), mouth: m(R.red), head: m(R.green), tooth: m(R.bone), eyeb: m(R.green) }, draw(D, t) {
    const o = up(S(t * 3.2)) * 5, w = S(t * 3) * 1.5; D.c('tail', -9, 5, -17, 3.4, 4, 2.6); D.c('tail', -17, 3.4, -23, 5 + w, 2.6, 1); D.e('body', -5, 5.4, 9.5, 5); D.c('belly', -11, 2.2, 2, 2.2, 1.8, 1.8); for (let i = 0; i < 6; i++) { const u = -18 + i * 3.6, v = 6 + S(i / 5 * 2.6) * 4.2; D.p('ridge', [u - 1.8, v - 0.6, u + 1.8, v - 0.6, u - 0.6, v + 3]); }
    D.c('lf', -9, 4, -11, 1, 2, 1.4); D.c('lf', 0, 4, 2, 1, 2, 1.4); D.p('mouth', [4, 3, 21, 3, 20, 5 + o, 4, 8]); D.c('jaw', 4, 2.6, 20, 1.8, 2, 1.3); D.c('head', 4, 7, 9, 7.4 + o * 0.3, 4, 3.2); D.c('head', 9, 7.4 + o * 0.3, 20, 6 + o, 2.9, 1.8); for (let i = 0; i < 4; i++) { const u = 10 + i * 3; D.p('tooth', [u - 1, 5 + o * (0.3 + i * 0.2), u + 1, 5 + o * (0.3 + i * 0.2), u, 2.6 + o * (0.3 + i * 0.2)]); if (o > 2) D.p('tooth', [u - 2.4, 3, u - 0.4, 3, u - 1.4, 5.4]); } D.e('eyeb', 6, 11 + o * 0.2, 2.8, 2.6); D.dot(6, 11 + o * 0.2, 2, 2, YEL); D.dot(7, 11 + o * 0.2, 1, 2, INK); } },
  // ---- inside the temple -----------------------------------------------------------------------------------------
  bat: { w: 12, air: 1, parts: { wf: far(R.purple), body: m(R.purple), ear: m(R.purple), head: m(R.purple), inner: m(R.pink), wn: m(R.purple), tooth: m(R.bone) }, draw(D, t) {
    const f = S(t * 13), y = 15 - f * 1.5, k = f * 8; for (const [n, d] of [['wf', 1], ['wn', -1]]) D.p(n, [d * 3, y + 3, d * 9, y + 6 + k * 0.7, d * 16, y + 3 + k, d * 14, y - 2 + k * 0.6, d * 11, y + k * 0.3, d * 8, y - 4 + k * 0.2, d * 5, y - 2]);
    D.p('ear', [-5, y + 5, -5, y + 12, -0.5, y + 7]); D.p('ear', [6, y + 5, 6.5, y + 12, 2, y + 7]); D.p('inner', [-4, y + 6, -4.2, y + 9.6, -2, y + 7]); D.e('body', 0.5, y - 1, 4.8, 5); D.e('head', 1, y + 3, 5.8, 5); D.dot(-1, y + 4, 2, 2, YEL); D.dot(4, y + 4, 2, 2, HOT); D.p('tooth', [-0.5, y + 0.6, 1.2, y + 0.6, 0.2, y - 2]); D.p('tooth', [2.4, y + 0.6, 4.2, y + 0.6, 3.4, y - 2]); } },
  spider: { w: 14, air: 1, parts: { lf: far(R.dark), belly: m(R.dark), mark: m(R.red), head: m(R.dark), ln: m(R.dark) }, draw(D, t) {
    const y = 13 + S(t * 2) * 3; D.dot(0, y + 32, 1, 46, R.white[1]); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const k = S(t * 6 + i * 1.6 + s) * 1.2, u = s * (8 + (i % 2) * 3), v = y + 7 - i * 3; D.c(s < 0 ? 'lf' : 'ln', 0, y, u, v + 2 + k, 1.1, 0.9); D.c(s < 0 ? 'lf' : 'ln', u, v + 2 + k, u + s * 3, v - 6 + k, 0.9, 0.6); }
    D.e('belly', 0, y + 3, 7, 6.4); D.e('mark', 0, y + 5, 2, 2.6); D.e('head', 1, y - 4, 4.6, 4); D.dot(-1, y - 4, 2, 2, R.red[3]); D.dot(3, y - 4, 2, 2, R.red[3]); D.dot(0, y - 1.6, 1, 1, R.red[4]); D.dot(3, y - 1.6, 1, 1, R.red[4]); } },
  cobra: { w: 22, parts: { coil: m(R.teal, { pattern: (u) => (abs(S(u * 0.9)) > 0.9 ? 1 : 0) }), hood: m(R.teal), belly: m(R.gold, { pattern: (u, v) => (abs(S(v * 1.6)) > 0.9 ? -1 : 0) }), head: m(R.teal), tongue: m(R.red) }, draw(D, t) {
    const s = S(t * 2.6) * 2, q = S(t * 9) > 0.2 ? 1 : 0; D.c('coil', -12, 2 + S(t * 5) * 0.6, -6, 2, 1, 2); D.e('coil', 0, 3, 10.5, 3.2); D.e('coil', -1, 7, 7.6, 2.8); D.c('hood', -3, 8, -3 + s * 0.5, 15, 3, 3); D.e('hood', -1 + s, 18.5, 7, 7.6); D.c('belly', -1, 9, 1 + s, 21, 2.2, 3); D.e('head', 3 + s, 25, 5.6, 3.8, -0.1); if (q) { D.c('tongue', 8 + s, 23.6, 13 + s, 22.6, 0.6, 0.5); D.dot(14 + s, 24, 1, 1, R.red[3]); D.dot(14 + s, 21.6, 1, 1, R.red[3]); } eye(D, 4 + s, 25.5); } },
  mask: { w: 12, air: 1, parts: { flame: m(R.purple), crown: m(R.gold), face: m(R.green), brow: m(R.gold), tusk: m(R.bone), lip: m(R.red), hole: m(R.dark, { flat: true, base: 0 }) }, draw(D, t) {
    const y = 13 + S(t * 2.6) * 2, a = S(t * 9), l = S(t * 1.7) * 0.06; D.p('flame', [-9, y + 6, -14 + a, y + 10, -10, y - 1, -13 - a, y - 5, -6, y - 7, 6, y - 7, 13 + a, y - 5, 10, y - 1, 14 - a, y + 10, 9, y + 6]); D.p('crown', [-8, y + 5, -8, y + 9, -4, y + 9.6, -3, y + 13, 1, y + 17.4, 4, y + 13, 5, y + 9.6, 9, y + 9, 9, y + 5]); D.e('face', 0.5, y, 9.2, 8.6, l);
    D.e('hole', -3, y + 2, 2.8, 2.2); D.e('hole', 4.5, y + 2, 2.8, 2.2); D.c('brow', -7, y + 6.6, -1, y + 4.6, 1, 1); D.c('brow', 8, y + 6.6, 2.4, y + 4.6, 1, 1); D.c('lip', -4, y - 4, 5.5, y - 4, 1.5, 1.5); D.p('tusk', [-5, y - 4, -3, y - 4, -4.6, y + 0.4]); D.p('tusk', [5, y - 4, 7, y - 4, 6.6, y + 0.4]); D.dot(-3, y + 2, 2, 2, R.red[3]); D.dot(5, y + 2, 2, 2, R.red[3]); } },
  ghosturn: { w: 18, parts: { ghost: m(R.teal), arm: m(R.teal), urn: m(R.dark, { base: 3 }), band: m(R.gold), rim: m(R.gold) }, draw(D, t) {
    const y = 20 + S(t * 3) * 1.4, w = S(t * 4) * 1.4; D.c('ghost', 0, 10, w * 0.5, 16, 3.4, 5); D.e('ghost', 1 + w * 0.5, y, 6.6, 6.4); D.p('ghost', [-3 + w * 0.5, y + 4, -7, y + 9 + w, 1, y + 6]); D.c('arm', -5, 16, -10, 19 + w * 1.5, 1.8, 1.6); D.c('arm', 6, 16, 11, 19 - w * 1.5, 1.8, 1.6); D.e('urn', 0, 6.6, 9, 6.6); D.c('urn', -4, 1, 4, 1, 1.4, 1.4); D.c('rim', -6, 13, 6, 13, 1.4, 1.4); D.c('band', -8, 7, 8, 7, 1, 1); D.dot(0 + w * 0.5, y, 2, 3, INK); D.dot(4 + w * 0.5, y, 2, 3, INK); D.dot(2 + w * 0.5, y - 4, 2, 2, INK); } },
  // ---- the rooftop ----------------------------------------------------------------------------------------------
  hornbill: { w: 12, air: 1, parts: { wf: far(R.dark), tail: m(R.white), body: m(R.dark), neck: m(R.white), head: m(R.dark), beak: m(R.gold), casque: m(R.red), wn: m(R.dark), tip: m(R.white) }, draw(D, t) {
    const f = S(t * 8), y = 14 - f * 1.4, k = f * 9; D.p('wf', [-1, y + 2, 5, y + 4 + k * 0.8, 1, y + 6 + k, -6, y + 4 + k * 0.7, -5, y + 1]); D.p('tail', [-6, y + 1, -16, y + 2, -15, y - 3, -6, y - 2]); D.e('body', -1, y, 8, 4.8, 0.1); D.c('neck', 5, y + 2, 7, y + 5, 3, 2.8); D.e('head', 8, y + 6, 3.8, 3.6); D.c('beak', 10, y + 5.6, 14, y + 4, 2, 1.4); D.c('beak', 14, y + 4, 16, y + 1.6, 1.4, 0.6); D.c('casque', 8, y + 9.4, 12.4, y + 8, 1.5, 1.2);
    D.p('wn', [3, y + 2, 2, y + 4 + k * 0.8, -4, y + 6 + k * 1.1, -12, y + 3 + k, -8, y]); D.p('tip', [-4, y + 6 + k * 1.1, -12, y + 3 + k, -9, y + 1 + k * 0.6, -3, y + 3.4 + k * 0.7]); D.dot(9, y + 6.6, 2, 2, R.red[3]); } },
  gecko: { w: 28, parts: { lf: far(R.teal), tail: m(R.teal, { pattern: (u) => (abs(S(u * 0.9)) > 0.86 ? 1 : 0) }), body: m(R.teal), spot: m(R.clay), ln: m(R.teal), head: m(R.teal), jaw: m(R.white) }, draw(D, t) {
    const q = t * 11, w = S(q * 0.5) * 2, o = up(S(t * 2.6)) * 2, near = legs(D, q, 5, -6, 4, 1.1, 'ln', 'lf', 3.4); D.c('tail', -7, 7, -13, 6 + w, 3, 2); D.c('tail', -13, 6 + w, -16, 13 + w, 2, 0.9); D.e('body', -1, 8, 8.6, 4.8); near(); D.c('body', 4, 9, 8, 12, 4, 3.6); D.e('jaw', 11, 11 - o * 0.5, 4.6, 2.2); D.e('head', 9.5, 14 + o * 0.4, 6.4, 4.2, -0.1);
    for (const [u, v] of [[-7, 9], [-3, 11], [1, 10], [-1, 7], [-12, 7 + w]]) D.e('spot', u, v, 1.4, 1.1); D.e('head', 9, 17.4 + o * 0.4, 3, 2.8); eye(D, 9.5, 17.6 + o * 0.4, YEL); } },
  cloud: { w: 14, air: 1, parts: { back: far(R.white), body: m(R.white), bolt: m(R.gold), brow: m(R.dark) }, draw(D, t) {
    const y = 15 + S(t * 2.4) * 1.6, a = S(t * 3) * 0.5, z = S(t * 5) > 0.3; if (z) { D.p('bolt', [-3, y - 4, 2, y - 4, 0, y - 8, 3, y - 8, -2, y - 14, -1, y - 9.4, -4, y - 9.4]); } D.e('back', -6, y + 4, 5.6 + a, 5); D.e('back', 7, y + 3, 5, 4.6 - a); D.e('body', 1, y + 6, 7, 6 + a); D.e('body', -9, y - 0.6, 5, 4); D.e('body', 10, y - 0.6, 4.6, 4); D.e('body', 0, y, 11, 5.6);
    D.dot(-2, y + 2, 2, 3, INK); D.dot(5, y + 2, 2, 3, INK); D.c('brow', -5, y + 7, 0, y + 5, 0.8, 0.8); D.c('brow', 9, y + 7, 4.4, y + 5, 0.8, 0.8); D.dot(0, y - 1.6, 5, 1, INK); D.dot(8, y - 0.4, 2, 1, R.pink[2]); D.dot(-6, y - 0.4, 2, 1, R.pink[2]); } },
  kite: { w: 10, air: 1, parts: { tail: m(R.gold), bow: m(R.gold), wing: m(R.red), low: m(R.blue), body: m(R.gold) }, draw(D, t) {
    const y = 18 + S(t * 2) * 2, a = S(t * 2 + 1) * 0.16, r = (u, v) => [u * C(a) - v * S(a), y + u * S(a) + v * C(a)], P = (...q) => { const o = []; for (let i = 0; i < q.length; i += 2) o.push(...r(q[i], q[i + 1])); return o; };
    for (const s of [-1, 1]) { let u = s * 3, v = y - 8; for (let i = 1; i < 5; i++) { const x = s * (3 + i * 0.6) + S(t * 6 - i * 0.9 + s) * i * 0.6, w = v - 2.4; D.c('tail', u, v, x, w, 1.6, 1.4); u = x; v = w; } } D.p('low', P(0, 0, -8, -8, 0, -6, 8, -8)); D.p('wing', P(0, 8, -6, 6, -14, 1, -9, -1, 0, -3, 9, -1, 14, 1, 6, 6)); D.p('body', P(0, 11, -2.6, 5, 0, -7, 2.6, 5));
    const b = r(-6, 2.4), c = r(6, 2.4); D.dot(b[0], b[1], 3, 3, R.white[4]); D.dot(c[0], c[1], 3, 3, R.white[4]); D.dot(b[0] + 0.6, b[1], 1, 2, INK); D.dot(c[0] + 0.6, c[1], 1, 2, INK); D.dot(...r(0, 3), 1, 1, INK); } },
  garuda: { w: 24, parts: { wf: far(R.stone), body: m(R.stone, { pattern: (u, v) => (abs(S(v * 1.5)) > 0.9 ? -1 : 0) }), leg: m(R.stone), wn: m(R.stone, { base: 3, pattern: (u) => (abs(S(u * 1.3)) > 0.9 ? -2 : 0) }), belt: m(R.gold), head: m(R.stone), beak: m(R.gold), crest: m(R.red) }, draw(D, t) {
    const f = S(t * 3) * 2.4, l = up(S(t * 6)) * 2, k = up(-S(t * 6)) * 2; D.p('wf', [3, 17, 9, 26 + f, 15, 24 + f, 13, 14 + f * 0.6, 10, 10, 4, 9]); D.p('wn', [-3, 17, -9, 26 + f, -15, 24 + f, -13, 14 + f * 0.6, -10, 10, -4, 9]); D.c('leg', -3.4, 7, -4, 2 + l, 3.2, 2.4); D.c('leg', 3.4, 7, 4.4, 2 + k, 3.2, 2.4); D.e('body', 0, 12.5, 6.6, 7); D.c('belt', -5, 8, 5.4, 8, 1.3, 1.3); D.p('crest', [-4, 25, -4, 29.6, 0, 27, 2, 30.6, 4, 25]); D.e('head', 1, 22, 5.4, 4.8); D.c('beak', 5, 21.6, 9, 20.4, 2, 1.4); D.c('beak', 9, 20.4, 9.8, 18, 1.4, 0.6); D.dot(1, 23, 3, 2, YEL); D.dot(3, 23, 1, 1, INK); } },
  lotusbud: { w: 22, parts: { base: m(R.stone), pb: far(R.stone), petal: m(R.stone, { base: 3 }), tip: m(R.gold), hole: m(R.dark, { flat: true, base: 0 }) }, draw(D, t) {
    const o = up(S(t * 2.2)) * 2.4, h = up(S(t * 6)) * up(S(t * 1.1)) * 2; D.p('base', [-10, h, 10, h, 8, 4 + h, -8, 4 + h]); D.p('base', [-7, 4 + h, 7, 4 + h, 9, 8 + h, -9, 8 + h]); for (const s of [-1, 1]) D.p('pb', [s * 2, 8 + h, s * (11 + o), 14 + h, s * (9 + o), 22 + h, s * 3, 20 + h]); D.p('petal', [-7, 8 + h, 7, 8 + h, 9, 15 + h, 5, 22 + h, 0, 26.4 + h, -5, 22 + h, -9, 15 + h]); D.c('tip', 0, 25 + h, 0, 29 + h, 1.7, 0.7); D.e('hole', -3, 16.5 + h, 2.4, 2.8); D.e('hole', 4, 16.5 + h, 2.4, 2.8); D.p('hole', [-3, 11.5 + h, 5, 11.5 + h, 3, 9.6 + h, -1, 9.6 + h]); D.dot(-3, 16.5 + h, 2, 2, HOT); D.dot(4, 16.5 + h, 2, 2, HOT); } },
};

/** who lives in each scene: what the page places there (app.js names the same kinds) */
export const CAST = {
  forest: ['boar', 'frog', 'snapper', 'monkey', 'beetle', 'stump', 'briar'],
  village: ['rooster', 'crab', 'scarecrow', 'calf', 'jar', 'palmfruit', 'stakes'],
  causeway: ['golem', 'lion', 'wisp', 'naga', 'block', 'croc'],
  temple: ['bat', 'spider', 'cobra', 'mask', 'ghosturn', 'block'],
  roof: ['hornbill', 'gecko', 'cloud', 'kite', 'garuda', 'lotusbud'],
};
