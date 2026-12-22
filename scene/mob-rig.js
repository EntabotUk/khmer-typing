// Turns an enemy's drawing (mobs.js) into a figure of the engine: pose it, then draw it at a place of the frame.
import { createFigure } from './engine/pixelcore.js';

const OUT = 0x0a0806, GW = 72, GH = 76, OX = 36, OY = 68;

export function createMob(def, body = null, light = null) {
  const fig = createFigure({ size: [GW, GH], outline: OUT, light: [-0.55, -0.83], root: [OX, OY], parts: def.parts });
  const P = fig.part, POSE = { turn: -1, rot: 0, dx: 0, sy: 1 }, dots = [];
  const US = new Float64Array(16), VS = new Float64Array(16);
  let nDots = 0;
  const D = {
    e: (p, u, v, ru, rv, tilt = 0) => fig.ellipse(u, v, ru, rv, P[p], tilt),
    c: (p, u0, v0, u1, v1, r0, r1) => fig.capsule(u0, v0, u1, v1, r0, r1, P[p]),
    p(p, q) { const n = q.length >> 1; for (let i = 0; i < n; i++) { US[i] = q[2 * i]; VS[i] = q[2 * i + 1]; } fig.poly(US, VS, n, P[p]); },
    l: (p, u0, v0, u1, v1) => fig.line(u0, v0, u1, v1, P[p]),
    /** a flat mark over the figure (eyes, mouths): w × h px centred on (u, v) */
    dot(u, v, w, h, c) { const d = dots[nDots] ??= {}; nDots++; d.u = u; d.v = v; d.w = w; d.h = h; d.c = c; },
  };
  return {
    w: def.w, air: !!def.air,
    pose(t, sy) { POSE.sy = sy; nDots = 0; fig.begin(POSE); def.draw(D, t); fig.finish(); },
    draw(r, x, y) {
      const b = r.batch ?? r;
      if (body) b.style(body);
      fig.draw(b, x, y);
      let style = null;
      for (let i = 0; i < nDots; i++) {
        const d = dots[i], s = d.c === OUT ? body : light;   // dark marks are painted, bright ones shine
        if (s && s !== style) b.style(style = s);
        b.rect(Math.round(x - d.u - d.w / 2), Math.round(y - d.v * POSE.sy - d.h / 2), d.w, d.h, d.c);
      }
    },
    stats: () => fig.stats(),
  };
}
