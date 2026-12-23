// Enemies drawn by the pixel stage: one for every shown .monster element of the game, of the kind its data-mob names.
// The DOM element keeps its place and its label; this draws what stands there (the art: mobs.js) and how it goes:
//   data-hit="stomp"   squashed flat under the explorer's boots, then a puff
//   data-hit="smash"   knocked to pieces that fly off and drop
//   data-hit="jump"    leapt over: it sinks away behind the explorer

import { Z, contactShadow, liveStyle } from './engine/pixelcore.js';
import { MOBS, CAST } from './mobs.js';
import { createMob } from './mob-rig.js';

const S_FIG = liveStyle({ z: Z.HERO + 0.01, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' });
const S_EYE = liveStyle({ z: Z.HERO + 0.005, occ: 0, emis: 200, outline: null, shade: 'flat' });
const S_BIT = liveStyle({ z: Z.HERO + 0.004, occ: 0, emis: 40, outline: null, shade: 'flat' });
/** light of their own, so they read in the dark rooms; in the open air it would only haze them */
const GLOW = { temple: 46, roof: 20, village: 16, causeway: 10 }, EYES = { temple: 200, causeway: 90, village: 50 };
const OUT = 0x0a0806, PUFF = [0xffffff, 0xfff4c0, 0xffd060];

/** the material colours of a theme's enemies, for its palette */
export function mobRamps(theme) {
  const all = new Set();
  for (const k of CAST[theme] || []) for (const p of Object.values(MOBS[k].parts)) all.add(p.ramp);
  return [...all];
}

// one figure per kind for the whole game, posed anew for each enemy that shows it: the first pose of a figure is slow,
// so they are kept from lesson to lesson, and rehearse() gets it over with behind the start menu
const figs = {};
const figOf = (k) => figs[k] ??= createMob(MOBS[k] || MOBS.golem, S_FIG, S_EYE);

/** @param {Element} stageEl @param {string} theme */
export function createEnemies(stageEl, theme) {
  const seen = new WeakMap();
  const EMIS = GLOW[theme] || 0;
  let seedN = 0;

  /** the colours a smashed enemy breaks into */
  const bitsOf = (k) => Object.values((MOBS[k] || MOBS.golem).parts).map((p) => p.ramp[p.ramp.length >> 1]);

  function pieces(r, x, y, a, o) {
    r.batch.style(S_BIT);
    const cols = o.bits ??= bitsOf(o.kind);
    for (let i = 0; i < 14; i++) {
      const k = (i * 0.618 + o.seed) % 1, vx = (k - 0.3) * 110, vy = 60 + ((i * 0.37) % 1) * 90, s = i % 3 === 0 ? 4 : i % 3 === 1 ? 3 : 2;
      const px = Math.round(x + (k - 0.5) * 16 + vx * a), py = Math.round(Math.min(y - s, y - 6 - ((i * 0.29) % 1) * 16 - vy * a + 260 * a * a));
      if (a > 0.32 && (i + Math.floor(a * 30)) % 2) continue;   // blinks out
      r.batch.rect(px - 1, py - 1, s + 2, s + 2, OUT); r.batch.rect(px, py, s, s, cols[i % cols.length]);
    }
  }
  function puff(r, x, y, a) {
    r.batch.style(S_BIT);
    for (let i = 0; i < 9; i++) {
      const g = i / 9 * 6.283, d = 5 + a * 58, s = a < 0.16 ? 3 : a < 0.3 ? 2 : 1;
      r.batch.rect(Math.round(x + Math.cos(g) * d * 1.3), Math.round(y - 5 - Math.abs(Math.sin(g)) * d * 0.7), s, s, PUFF[i % 3]);
    }
  }

  return {
    /** draw the i-th kind of this theme's cast once, while nobody sees the stage */
    rehearse(r, i, x, y) {
      const k = CAST[theme][i];
      if (!k) return;
      S_FIG.emis = EMIS; S_EYE.emis = EYES[theme] || 0;
      const fig = figOf(k);
      fig.pose(0, 1); fig.draw(r, x, y);
    },
    /**
     * @param {any} r @param {number} t @param {number} camX
     * @param {(rect: DOMRect) => { x: number, y: number }} toFrame
     */
    draw(r, t, camX, toFrame) {
      S_FIG.emis = EMIS; S_EYE.emis = EYES[theme] || 0;
      for (const el of stageEl.querySelectorAll('.monster')) {
        if (el.id === 'monster') continue;
        let o = seen.get(el);
        const hit = el.classList.contains('crumble');
        if (hit && o && o.gone) continue;
        const kind = el.dataset.mob || 'golem';
        if (!hit) {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.35) continue;
        }
        if (!o || o.kind !== kind) { o = { kind, seed: (seedN++ * 0.37) % 1, at: -1, x: 0, y: 0, world: 0, gone: false, bits: null }; seen.set(el, o); }
        const fig = figOf(kind);
        if (!hit) {
          const p = toFrame(el.getBoundingClientRect());
          o.at = -1; o.x = p.x; o.y = p.y; o.world = camX;
          const x = Math.round(p.x) + camX, y = Math.round(p.y);
          fig.pose(t + o.seed * 9, 1); fig.draw(r, x, y);
          contactShadow(r.fx, x, y, fig.w * (fig.air ? 0.8 : 1), Z.HERO + 0.004, 0);
          continue;
        }
        // defeated: it stays at its spot of the world while the scene walks on
        if (o.at < 0) o.at = t;
        const a = t - o.at, how = el.dataset.hit || 'stomp', x = Math.round(o.x) + o.world, y = Math.round(o.y);
        if (a > 0.5 || !o.y) { o.gone = true; continue; }
        if (how === 'smash') { pieces(r, x, y, a, o); continue; }
        const sy = how === 'jump' ? 1 - a * 2.4 : Math.max(0.28, 1 - a * 9);
        if (a < (how === 'jump' ? 0.36 : 0.2)) { S_FIG.emis = how === 'jump' ? EMIS : EMIS + 60; fig.pose(o.at + o.seed * 9, Math.max(0.12, sy)); fig.draw(r, x, y); S_FIG.emis = EMIS; }
        if (how === 'stomp' && a > 0.06) puff(r, x, y, a - 0.06);
      }
    },
  };
}
