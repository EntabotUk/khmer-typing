// Enemies drawn by the pixel stage: one figure for every shown .monster element of the game, of the kind its class
// names. The DOM element keeps its place, its label and its crumble animation; this draws what stands there.
//
//   golem          a squat stone guardian with glowing eyes, stomping in place
//   bat            a fruit bat flapping on a membrane wing rig
//   cyber-crate    a carved stone block with a glowing glyph
//   (other kinds fall back to the golem until their scene is drawn)

import {
  Z, rampFrom, createFigure, createWing, wingPose, flapAt, createFlap, wingToFigure, contactShadow, liveStyle,
} from './engine/pixelcore.js';

const OUT = 0x0a0806;
export const STONE = rampFrom([0x2a2420, 0x4a4038, 0x6e6254, 0x968872, 0xbcae94, 0xe0d4b8], 7);
export const MOSS = rampFrom([0x1c2a12, 0x34501e, 0x56782e, 0x80a444], 5);
export const BATFUR = rampFrom([0x1a1014, 0x3a2028, 0x5e3440, 0x84505a, 0xa87278], 6);
export const BATWING = rampFrom([0x140c10, 0x2e1820, 0x4c2834, 0x6c3c48], 5);
export const GLOW = rampFrom([0x803000, 0xff9020, 0xffd060, 0xfff4c0], 4);
export const ENEMY_RAMPS = [STONE, MOSS, BATFUR, BATWING, GLOW];

const S_FIG = liveStyle({ z: Z.HERO + 0.01, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' });
const S_EYE = liveStyle({ z: Z.HERO + 0.005, occ: 0, emis: 200, outline: null, shade: 'flat' });

function createGolem() {
  const fig = createFigure({
    size: [60, 60], outline: OUT, light: [-0.55, -0.83], root: [30, 52],
    parts: {
      armFar: { ramp: STONE, dim: 1 }, legFar: { ramp: STONE, dim: 1 }, legNear: { ramp: STONE },
      body: { ramp: STONE, pattern: (u, v) => (Math.abs(v - 12) < 0.6 || Math.abs(v - 17) < 0.6 ? -1 : 0) },
      moss: { ramp: MOSS }, head: { ramp: STONE }, armNear: { ramp: STONE },
    },
  });
  const P = fig.part, POSE = { turn: -1, rot: 0, dx: 0, sy: 1 };
  return {
    w: 26,
    pose(t, seed) {
      const step = Math.sin(t * 2.4 + seed * 6.3), lift = Math.max(0, step) * 2;
      fig.begin(POSE);
      fig.z(-2); fig.capsule(-6, 18, -4 - step, 9, 3.4, 3, P.armFar);
      fig.capsule(-4, 8, -4, lift, 3.2, 3.2, P.legFar);
      fig.z(0); fig.ellipse(0, 14, 10, 8, P.body);
      fig.ellipse(-3, 20, 6, 2.2, P.moss);
      fig.ellipse(1, 24, 6, 5, P.head);
      fig.z(2); fig.capsule(4, 8, 4, Math.max(0, -step) * 2, 3.2, 3.2, P.legNear);
      fig.capsule(7, 18, 9 + step, 8, 3.6, 3.2, P.armNear);
      fig.z(0); fig.finish();
    },
    draw(r, x, y) {
      r.batch.style(S_FIG); fig.draw(r.batch, x, y);
      r.batch.style(S_EYE);
      r.batch.rect(x - 4, y - 25, 2, 1, GLOW[3]);   // the eyes: facing left, toward the explorer
      r.batch.rect(x, y - 25, 1, 1, GLOW[2]);
    },
  };
}

function createBat() {
  const fig = createFigure({
    size: [80, 60], outline: OUT, light: [-0.55, -0.83], root: [40, 36],
    parts: {
      primFar: { ramp: BATWING, dim: 1 }, wingFar: { ramp: BATWING, dim: 1 }, body: { ramp: BATFUR },
      ear: { ramp: BATFUR }, head: { ramp: BATFUR }, primNear: { ramp: BATWING }, wingNear: { ramp: BATWING },
    },
  });
  const P = fig.part;
  const near = createWing({ arm: 8, hand: 10, chord: 8, primaries: 0, primLen: 0, lean: -0.45 });
  const far = createWing({ arm: 8, hand: 9, chord: 7, primaries: 0, primLen: 0, lean: 0.25 });
  const FL = createFlap(), POSE = { turn: -1, rot: 0, dx: 0 };
  let bob = 0;
  return {
    w: 14,
    pose(t, seed) {
      flapAt(FL, (t * 4.5 + seed) % 1);
      bob = Math.round(FL.bob * 3);
      fig.begin(POSE);
      fig.z(-3); wingPose(far, 0, 6, FL.elev + 0.05, FL.vel, 1, FL.fan); wingToFigure(fig, far, P.primFar, P.wingFar, 1);
      fig.z(0); fig.ellipse(0, 5, 5.5, 4.4, P.body);
      fig.ellipse(4.5, 8, 3.8, 3.4, P.head);
      fig.capsule(3, 10, 2.5, 14, 1.2, 0.7, P.ear); fig.capsule(6, 10, 6.5, 14, 1.2, 0.7, P.ear);
      fig.z(3); wingPose(near, 0, 6, FL.elev, FL.vel, 1, FL.fan); wingToFigure(fig, near, P.primNear, P.wingNear, 1.1);
      fig.z(0); fig.finish();
    },
    draw(r, x, y) {
      r.batch.style(S_FIG); fig.draw(r.batch, x, y - bob);
      r.batch.style(S_EYE); r.batch.rect(x - 7, y - bob - 9, 1, 1, GLOW[3]); r.batch.rect(x - 4, y - bob - 9, 1, 1, GLOW[2]);
    },
  };
}

function createBlock() {
  const fig = createFigure({
    size: [50, 50], outline: OUT, light: [-0.55, -0.83], root: [25, 44],
    parts: {
      block: { ramp: STONE, base: 3, pattern: (u, v) => (Math.abs(v - 10) < 0.6 ? -1 : 0) },
      moss: { ramp: MOSS },
    },
  });
  const P = fig.part, POSE = { turn: 1, rot: 0, dx: 0 };
  const U = new Float64Array([-10, 10, 10, -10]), V = new Float64Array([0, 0, 20, 20]);
  const MU = new Float64Array([-10, 2, -3, -10]), MV = new Float64Array([20, 20, 17, 14]);
  let glow = 0;
  return {
    w: 22,
    pose(t, seed) {
      glow = 0.5 + 0.5 * Math.sin(t * 3 + seed * 6.3);
      fig.begin(POSE); fig.poly(U, V, 4, P.block); fig.poly(MU, MV, 4, P.moss); fig.finish();
    },
    draw(r, x, y) {
      r.batch.style(S_FIG); fig.draw(r.batch, x, y);
      // a carved glyph that glows on and off
      r.batch.style(S_EYE);
      const c = glow > 0.6 ? GLOW[3] : glow > 0.3 ? GLOW[2] : GLOW[1];
      r.batch.rect(x - 3, y - 16, 6, 1, c); r.batch.rect(x - 1, y - 16, 2, 8, c); r.batch.rect(x - 4, y - 8, 8, 1, c);
    },
  };
}

const MAKERS = { golem: createGolem, bat: createBat, 'cyber-crate': createBlock };
const KINDS = ['bat', 'cyber-crate', 'robot-sentinel', 'floor-gap', 'fish', 'crab', 'jelly'];

/** the kind a .monster element shows */
function kindOf(el) {
  for (const k of KINDS) if (el.classList.contains(k)) return MAKERS[k] ? k : 'golem';
  return 'golem';
}

/** @param {Element} stageEl */
export function createEnemies(stageEl) {
  const rigs = new WeakMap();   // one rig per element, made when it first shows
  let seedN = 0;
  return {
    /**
     * @param {any} r @param {number} t @param {number} camX
     * @param {(rect: DOMRect) => { x: number, y: number }} toFrame
     */
    draw(r, t, camX, toFrame) {
      for (const el of stageEl.querySelectorAll('.monster')) {
        if (el.id === 'monster') continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.35) continue;
        const kind = kindOf(el);
        let rig = rigs.get(el);
        if (!rig || rig.kind !== kind) { rig = { kind, fig: MAKERS[kind](), seed: (seedN++ * 0.37) % 1 }; rigs.set(el, rig); }
        const rect = el.getBoundingClientRect(), p = toFrame(rect);
        // a crumbling enemy flashes gold while the DOM shrinks it, and is gone once it is half its size
        const crumbling = el.classList.contains('crumble');
        const shrink = el.offsetWidth ? rect.width / el.offsetWidth : 1;
        if (crumbling && shrink < 0.5) continue;
        S_FIG.emis = crumbling ? 90 : 0;
        rig.fig.pose(t, rig.seed);
        const x = Math.round(p.x) + camX, y = Math.round(p.y);
        rig.fig.draw(r, x, y);
        S_FIG.emis = 0;
        if (kind !== 'bat') contactShadow(r.fx, x, y, rig.fig.w, Z.HERO + 0.004, 0);
      }
    },
  };
}
