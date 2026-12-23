// Pixel-art stage: draws the game scene (backgrounds, light, the explorer and the enemies) with the bundled
// pixelcore engine (scene/engine, MIT). The game logic in app.js is untouched: it keeps moving its DOM elements,
// and this module reads them every frame and draws the lit pixel version on a canvas behind them.
//
//   what it reads             what it draws
//   .adventure-stage          the theme (theme-temple / theme-lake / jungle) and --world-x (how far the world scrolled)
//   #explorer                 the hero: where it stands, and its action class (running, jump, stomp, smash, wobble)
//   .monster (shown ones)     one enemy per element, of the kind its class names, fading and falling when it crumbles
//
// The frame is VIEW_W x VIEW_H px shown at 2x, anchored to the bottom left of the stage: when the stage is shorter
// than 2 x VIEW_H, the top (sky / ceiling) is cut, never the floor or the characters.

import {
  createApp, createVirtualInput, blockoutScene, bakeSceneSteps, buildPalette, registerPalette, prebuildPaletteLUT, hexToLinear, rampFrom,
  createBiped, cycle, areasFromEmitters, setFrame, createContext, prelinkPrograms,
} from './engine/pixelcore.js';
import { createRenderer } from './engine/gfx/renderer.js';
import { hallsPlan, paintHalls, loadHalls, HALLS_PERIOD } from './themes/halls.js';
import { createHallsLife } from './themes/halls-life.js';
import { roofPlan, paintRoof, loadRoof, ROOF_PERIOD } from './themes/roof.js';
import { createRoofLife } from './themes/roof-life.js';
import { forestPlan, FOREST_PERIOD } from './themes/forest.js';
import { createForestLife } from './themes/forest-life.js';
import { createVillageLife } from './themes/village-life.js';
import { villagePlan, VILLAGE_PERIOD } from './themes/village.js';
import { causewayPlan, CAUSEWAY_PERIOD } from './themes/causeway.js';
import { createCausewayLife } from './themes/causeway-life.js';
import { createEnemies, mobRamps } from './enemies.js';

export const VIEW_W = 640, VIEW_H = 150, SCALE = 2;
setFrame(VIEW_W, VIEW_H);
/** world px each theme's background repeats over: the camera wraps by it, so the scene never ends */
const PERIODS = { temple: HALLS_PERIOD, forest: FOREST_PERIOD, village: VILLAGE_PERIOD, causeway: CAUSEWAY_PERIOD, roof: ROOF_PERIOD };
// parts of the light shader no scene here uses (env.frame with a rim; a rim that is not a lit plane): without them the
// first visit, when the browser has to compile it, is seconds shorter. A scene that needs them must take them out here.
const LEAN = '#define NO_FRAME_RIM\n#define RIM_PLANE_ONLY\n';
const FLOOR_Y = VIEW_H - 15;  // the DOM floor is 30 css px high

// what each plan leaves to be drawn moving
const FOREST_LIVE = { vines: [], streams: [] }, VILLAGE_LIVE = { clouds: [], palms: [], houses: [], crown: null }, CAUSEWAY_LIVE = { clouds: [], vines: [], crowns: [], flames: [], water: [], woods: [], folk: {} };
const PLANS = { temple: () => hallsPlan(VIEW_W, VIEW_H), forest: () => forestPlan(VIEW_W, VIEW_H, PERIODS.forest, FOREST_LIVE), village: () => villagePlan(VIEW_W, VIEW_H, PERIODS.village, VILLAGE_LIVE), causeway: () => causewayPlan(VIEW_W, VIEW_H, PERIODS.causeway, CAUSEWAY_LIVE), roof: () => roofPlan(VIEW_W, VIEW_H) };
/** per theme: what moves in its background, drawn every frame at the depth of the background planes */
const LIFE = { temple: (stack, baked) => createHallsLife(stack, PERIODS.temple, VIEW_W, baked.layers), forest: (stack) => createForestLife(FOREST_LIVE, stack, PERIODS.forest, VIEW_W, VIEW_H), village: (stack) => createVillageLife(VILLAGE_LIVE, stack, PERIODS.village, VIEW_W, VIEW_H), causeway: (stack) => createCausewayLife(CAUSEWAY_LIVE, stack, PERIODS.causeway, VIEW_W), roof: (stack) => createRoofLife(stack, PERIODS.roof, VIEW_W) };
const LIT = { causeway: () => [rampFrom([0x1e140c, 0x3e2a18, 0x604228, 0x84603c, 0xa07a4c], 6), [0xa37b56, 0x765036]] };   // causeway: the browns its stone takes in the evening light
/** the temple's rooms come as a picture: fetched right away; without it Lesson 5 keeps the old CSS scene */
const halls = loadHalls().catch((err) => { console.warn('[pixel-stage] no halls:', err); delete PLANS.temple; });
const roof = loadRoof().catch((err) => { console.warn('[pixel-stage] no roof:', err); delete PLANS.roof; });   // the same for Lesson 6

// ---- the explorer ------------------------------------------------------------------------------------------------
const SKIN = rampFrom([0x2c1810, 0x6e4030, 0xb07858, 0xdcaa84, 0xf6dcc0], 6);
const SHIRT = rampFrom([0x2e2a1a, 0x5e5636, 0x948a5c, 0xc8bc88, 0xece2b8], 6);   // khaki
const PANTS = rampFrom([0x140e0a, 0x34261a, 0x5a422c, 0x7e5e3e], 5);
const HAIR = rampFrom([0x0e0a0a, 0x2a1c18, 0x4c3428], 4);
const HAT = rampFrom([0x1a100a, 0x3c2614, 0x5e3e20, 0x7e5a30], 5);
const OUTLINE = 0x0a0806;

function createExplorer() {
  const R = createBiped({
    H: 30, head: 0.32, skin: SKIN, top: SHIRT, legs: PANTS, hair: HAIR, brow: HAIR[0], outline: OUTLINE,
    belt: true, face: true, name: 'explorer', sleeve: 'short',
    parts: { hat: { ramp: HAT, layer: 'head' } },
    add(fig, J, layer) {
      if (layer === 'head') {   // a brimmed explorer's hat
        fig.ellipse(J.headU, J.headV + J.headR * 0.55, J.headR * 1.7, J.headR * 0.28, R.part.hat);
        fig.ellipse(J.headU, J.headV + J.headR * 0.85, J.headR * 0.95, J.headR * 0.55, R.part.hat);
      }
    },
  });
  return R;
}

// ---- reading the DOM -----------------------------------------------------------------------------------------------
const stageEl = document.querySelector('.adventure-stage');
const explorerEl = document.getElementById('explorer');

const FORCED = new URLSearchParams(location.search).get('pxtheme');   // dev: show one theme whatever the lesson
function themeOf() {
  if (FORCED) return FORCED;
  if (stageEl.classList.contains('theme-temple')) return 'temple';
  if (stageEl.classList.contains('theme-forest')) return 'forest';
  if (stageEl.classList.contains('theme-village')) return 'village';
  if (stageEl.classList.contains('theme-causeway')) return 'causeway';
  if (stageEl.classList.contains('theme-roof')) return 'roof';
  if (stageEl.classList.contains('theme-lake')) return 'lake';
  return 'jungle';
}

const canvas = document.createElement('canvas');
canvas.id = 'pixel-stage';
canvas.width = VIEW_W * SCALE; canvas.height = VIEW_H * SCALE;
canvas.style.width = `${VIEW_W * SCALE}px`; canvas.style.height = `${VIEW_H * SCALE}px`;
stageEl.prepend(canvas);

/** the world scroll the game set, in frame px */
function worldX() {
  const v = parseFloat(stageEl.style.getPropertyValue('--world-x')) || 0;
  return v / SCALE;
}

// ---- one scene per theme ------------------------------------------------------------------------------------------
const built = {};
const PERF = { render: 0, frames: 0, builds: {}, switches: {} };
const building = {};
/** the scene of a theme, now: finishes on the spot what prepareTheme() has begun */
function buildTheme(name) {
  const it = built[name] ? null : building[name] ??= buildSteps(name);
  while (!built[name]) it.next();
  return built[name];
}
/** let the page breathe (draw, take keys) before the next piece of work */
const breathe = () => new Promise((ok) => setTimeout(ok, 0));
/** the same scene prepared in small pieces, so typing and the picture never stop for it */
async function prepareTheme(name) {
  const it = built[name] ? null : building[name] ??= buildSteps(name);
  while (!built[name]) { it.next(); await breathe(); }
  await prebuildPaletteLUT(name);
}
function* buildSteps(name) {
  const plan = PLANS[name](), PERIOD = PERIODS[name];
  yield;
  const t0 = performance.now();
  const B = blockoutScene(plan, { view: [VIEW_W, VIEW_H], figures: false });
  if (name === 'temple') B.stages.push(paintHalls(B.layerOf));
  if (name === 'roof') B.stages.push(paintRoof(B.layerOf));
  yield;
  const t1 = performance.now();
  registerPalette(name, buildPalette({ colors: B.colors, ramps: [SKIN, SHIRT, PANTS, HAIR, HAT, ...mobRamps(name), ...(LIT[name] ? LIT[name]() : [])] }));
  const t2 = performance.now();
  const baked = yield* bakeSceneSteps({ layers: B.stack.layers, stages: B.stages, view: [VIEW_W, VIEW_H], size: B.size, seed: B.seed, budgetMs: 8 });
  yield;
  const t3 = performance.now();
  const areas = [];
  for (const l of baked.layers) {
    if (l.name === 'sky' || areas.length >= 8) continue;
    const def = B.stack.layers.find((d) => d.name === l.name), par = def ? def.parallax : 1;
    const p = typeof par === 'number' ? par : par[0];
    // areasFromEmitters with parallax 1 gives layer px; the composite places an area at pt - homeCam·(1 - p), with
    // homeCam = clamp(pt - view/2, 0, camera travel): invert that for x (the scene does not scroll in y)
    for (const a of areasFromEmitters(l, { parallax: [1, 1], view: [VIEW_W, VIEW_H], max: 8 - areas.length, minEmis: 100, shape: 'pool', spread: 8, gain: 2.2, falloff: 0.35, onMaterial: 0.9 })) {
      const half = VIEW_W / 2;
      if (a.x > half) {
        const homed = (a.x - half * (1 - p)) / p;   // pt - (pt - half)(1 - p) = L
        a.x = homed - half <= PERIOD ? homed : a.x + PERIOD * (1 - p);   // past the travel: homeCam = PERIOD
      }
      areas.push(a);
    }
  }
  const env = B.stack.apply({ ...B.env, palette: name, areas, areaGlow: { wobble: 0 }, bloom: { halo: 0 }, lights: { dither: 0.02 } });
  const lamps = B.lamps.map((l) => ({ ...l, lin: hexToLinear(l.color), p: B.stack.planes.find((p) => p.name === l.layer)?.parallax ?? 1 }));
  PERF.builds[name] = [t1 - t0, t2 - t1, t3 - t2, performance.now() - t3].map(Math.round);
  console.info(`[pixel-stage] ${name} built in ${Math.round(performance.now() - t0)} ms (blockout ${Math.round(t1 - t0)}, palette ${Math.round(t2 - t1)}, bake ${Math.round(t3 - t2)}, light ${Math.round(performance.now() - t3)})`);
  built[name] = { B, baked, env, lamps, period: PERIOD, life: LIFE[name] ? LIFE[name](B.stack, baked) : null };
  return built[name];
}

let hero = null, rehearsal = -1;   // one explorer for all scenes; which enemy to draw once behind the start menu (-1: none)
function sceneFor(name) {
  return (app) => {
    const T = buildTheme(name);
    hero ??= createExplorer();
    const enemies = createEnemies(stageEl, name);
    const camera = { x: 0, y: 0 }, PERIOD = T.period;
    let camX = worldX(), walk = stageEl.dataset.walk, t = 0;
    return {
      camera,
      enter() {
        app.renderer.setEnvironment(T.env);
        app.renderer.preloadPalette(name);
        app.setLayers(T.baked);
      },
      update(dt) {
        t += dt;
        // ease toward the game's scroll (the CSS used a 0.45 s ease-out), wrapped by the period
        const target = worldX();
        let d = target - camX;
        if (stageEl.dataset.walk !== walk || Math.abs(d) > PERIOD * 4) {   // a level was entered: be there at once
          walk = stageEl.dataset.walk; camX = target; d = 0; T.life?.scatter?.(); }
        camX += d * Math.min(1, dt * 9);
        camera.x = Math.round(((camX % PERIOD) + PERIOD) % PERIOD);
      },
      render(r) {
        const tr0 = performance.now();
        const cr = canvas.getBoundingClientRect();
        const toFrame = (rect) => ({ x: (rect.left + rect.width / 2 - cr.left) / SCALE, y: (rect.bottom - cr.top) / SCALE });

        // the explorer
        const er = explorerEl.getBoundingClientRect(), e = toFrame(er), cls = explorerEl.classList;
        const p = hero.pose;
        const moving = cls.contains('running');
        p.legs = moving ? 'walk' : 'stand';
        p.stride = cycle(t, 0.5, 1);
        p.lean = cls.contains('wobble') ? Math.sin(t * 30) * 0.15 : moving ? 0.08 : 0;
        p.bow = cls.contains('smash') ? 0.5 : cls.contains('attack') ? 0.25 : 0;
        p.turn = 1;
        p.breath = Math.sin(t * 2.2);
        p.blink = (t % 3.7) < 0.12 ? 1 : 0;
        // in the temple a torch is held out in front: higher at rest, thrust forward at an enemy
        const thrust = p.bow > 0 ? 4 : 0, handU = 8 + thrust, handV = 15 + (moving ? Math.round(Math.sin(t * 12.5) * 0.7) : Math.round(p.breath * 0.4)) - thrust;
        p.hands[0] = name === 'temple' ? handU : NaN; p.hands[1] = name === 'temple' ? handV : NaN;
        hero.build();
        const hx = Math.round(e.x) + camera.x, hy = Math.min(FLOOR_Y, Math.round(e.y) - 0);
        T.life?.draw(r, t, { x: hx - camera.x + handU, y: hy - handV });
        hero.draw(r, hx, hy);
        // a soft warm light that goes with the explorer, so the hero always reads
        r.addLight({ x: hx + 4, y: hy - 22, color: hexToLinear(0xffe0b0), intensity: 0.7, radius: 60, kind: 'point', soft: true, important: true });

        // the enemies
        enemies.draw(r, t, camera.x, toFrame);
        if (rehearsal >= 0) enemies.rehearse(r, rehearsal, camera.x + 320, FLOOR_Y);
        PERF.render += performance.now() - tr0; PERF.frames++;
      },
    };
  };
}

// start after the game has drawn and settled, so the engine's set-up never delays the first screen
await new Promise((res) => (window.requestIdleCallback ? requestIdleCallback(() => res(), { timeout: 1500 }) : setTimeout(res, 300)));
const T0 = performance.now();
let app = null, settled = () => true;   // settled: the scene of the lesson on show is the one being drawn
await halls; await roof;
const first = PLANS[themeOf()] ? themeOf() : 'forest';
try {
  // 'gi' (light bouncing between surfaces) is left out: these flat evening scenes hardly show it, and in Chrome on
  // Windows its programs alone froze the page for more than a minute. The rest is built before the first frame,
  // in the background, so the menu and the typing never wait for it.
  // (the first theme is prepared meanwhile: the one of the lesson on show, so nothing is made and thrown away)
  await prepareTheme(first);
  const rendererOptions = { nopasses: 'gi', defines: LEAN, depth: buildTheme(first).B.stack.depth, scale: SCALE, autoResize: false };
  const spare = document.createElement('canvas');
  await prelinkPrograms(createContext(canvas).gl, () => createRenderer(spare, { width: VIEW_W, height: VIEW_H, ...rendererOptions }));
  spare.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  app = await createApp({
    canvas, width: VIEW_W, height: VIEW_H, seed: 7,
    scenes: { temple: sceneFor('temple'), forest: sceneFor('forest'), village: sceneFor('village'), causeway: sceneFor('causeway'), roof: sceneFor('roof') },
    initial: first,
    input: createVirtualInput(['none']),
    rendererOptions,
  });
} catch (err) {
  // no WebGL2 (or the engine failed): the game keeps its old CSS scene
  console.warn('[pixel-stage] off:', err);
  canvas.remove();
  stageEl.classList.remove('pixel-loading');
}

if (app) {
  let current = first, warming = null;
  settled = () => !warming && (!PLANS[themeOf()] || current === themeOf());
  const sync = () => {
    const theme = warming ?? themeOf();
    const on = !!PLANS[theme];
    stageEl.classList.toggle('pixel-on', on);
    // switch at once: the lesson change already redraws everything, so a fade would only read as a delay
    if (on && theme !== current) {
      const s0 = performance.now();
      app.replace(theme);
      current = theme;
      PERF.switches[theme] = Math.round(performance.now() - s0);
    }
    requestAnimationFrame(sync);
  };
  app.start();
  sync();
  // the first frame is on the canvas after this: until then the stage stays dark instead of showing the old art
  requestAnimationFrame(() => requestAnimationFrame(() => stageEl.classList.remove('pixel-loading')));
  // build the other themes' scenes while the browser is idle, one at a time, so a lesson change never waits for one
  (async () => {
    for (const n of Object.keys(PLANS)) {
      if (n === first) continue;
      await new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 2000 }) : setTimeout(ok, 50)));
      await prepareTheme(n);
      app.renderer.preloadPalette?.(n);
    }
    // the first frame of a scene is slow (the graphics card makes room for it): draw one of each while the start menu covers the stage
    const menu = document.getElementById('launch-menu-overlay'), covered = () => menu && !menu.classList.contains('hide') && !menu.classList.contains('leaving');
    for (const n of Object.keys(PLANS)) {
      if (!covered()) break;
      warming = n;
      for (let i = 0; i < 9 && covered(); i++) { rehearsal = i; await new Promise((ok) => requestAnimationFrame(ok)); }   // longer than any cast
      warming = null; rehearsal = -1;
      await new Promise((ok) => setTimeout(ok, 120));
    }
  })();
  console.info(`[pixel-stage] ready in ${Math.round(performance.now() - T0)} ms`);
}
window.pixelStage = { app, settled, built, PERF, readyMs: performance.now() - T0 };
