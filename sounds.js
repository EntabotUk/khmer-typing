// The game's small sounds, played with the browser's own synthesizer: no files to load. They borrow from Khmer
// music: struck bamboo bars like a roneat, and gongs. Each recipe gets a kit k and says what is struck and when (seconds).
(() => {
    const RECIPES = {
        // menus and switches
        move: (k) => k.bar(880, 0, 0.13, 0.12),
        pick: (k) => { k.bar(587, 0, 0.16, 0.16); k.bar(880, 0.06, 0.16, 0.22); },
        back: (k) => { k.bar(587, 0, 0.14, 0.14); k.bar(392, 0.06, 0.16, 0.2); },
        on: (k) => { k.bar(659, 0, 0.14, 0.12); k.bar(988, 0.07, 0.14, 0.2); },
        off: (k) => { k.bar(659, 0, 0.14, 0.12); k.bar(440, 0.07, 0.14, 0.2); },
        pause: (k) => { k.bar(523, 0, 0.16, 0.22); k.bar(392, 0.09, 0.18, 0.4); },
        resume: (k) => { k.bar(392, 0, 0.16, 0.18); k.bar(523, 0.08, 0.18, 0.32); },
        // into a lesson, and out of it
        enter: (k) => { k.gong(98, 0, 0.17, 2.4); [392, 440, 587].forEach((f, i) => k.bar(f, 0.05 + i * 0.13, 0.09, 0.45)); },
        count: (k) => k.bar(698, 0, 0.15, 0.12),
        go: (k) => { k.bar(784, 0, 0.16, 0.16); k.bar(1047, 0.07, 0.16, 0.36); },
        complete: (k) => {
            [523, 587, 659, 784, 880, 1047].forEach((f, i) => k.bar(f, i * 0.09, 0.13, 0.4));
            [523, 784, 1047].forEach((f) => k.bar(f, 0.64, 0.09, 1.1));
            k.gong(131, 0.62, 0.17, 2.6);
        },
        // typing: how the enemy is beaten, a space (which cannot be seen, so it is heard), a line finished
        stomp: (k) => { k.sweep(180, 58, 0, 0.3, 0.13); k.hiss(700, 220, 0, 0.16, 0.07); },
        smash: (k) => { k.hiss(2400, 600, 0, 0.26, 0.12); k.sweep(230, 80, 0, 0.24, 0.1); k.hiss(3200, 1500, 0.07, 0.1, 0.05); },
        jump: (k) => k.sweep(250, 560, 0, 0.17, 0.16, 'triangle'),
        space: (k) => k.bar(1319, 0, 0.13, 0.18),
        gap: (k) => k.bar(988, 0, 0.13, 0.24),
        line: (k) => [659, 784, 1047].forEach((f, i) => k.bar(f, i * 0.07, 0.15, 0.3)),
    };

    const LOUD = 1.7;   // beside the key pop
    function kit(ctx, out, t0) {
        const env = (at, vol, len) => {   // quick attack, then fades away
            const g = ctx.createGain(), t = t0 + at;
            g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * LOUD, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
            g.connect(out); return g;
        };
        const tone = (type, f, at, vol, len, to) => {
            const o = ctx.createOscillator(), t = t0 + at; o.type = type; o.frequency.setValueAtTime(f, t);
            if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
            o.connect(env(at, vol, len)); o.start(t); o.stop(t + len + 0.02);
        };
        return {
            /** a bamboo bar: its note, the short bright knock over it */
            bar: (f, at, vol, len) => { tone('sine', f, at, vol, len); tone('sine', f * 3.93, at, vol * 0.3, Math.min(len, 0.06)); tone('triangle', f * 2, at, vol * 0.12, len * 0.5); },
            /** a gong: notes that do not quite agree, the high ones dying first */
            gong: (f, at, vol, len) => [[1, 1], [1.006, 0.6], [1.49, 0.45], [2.03, 0.4], [2.76, 0.22], [3.62, 0.12]].forEach(([m, v]) => tone('sine', f * m, at, vol * v * 0.5, len / Math.sqrt(m))),
            sweep: (from, to, at, vol, len, type = 'sine') => tone(type, from, at, vol, len, to),
            hiss: (from, to, at, vol, len) => {
                const n = ctx.createBufferSource(), b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * (len + 0.02)), ctx.sampleRate), d = b.getChannelData(0), f = ctx.createBiquadFilter(), t = t0 + at;
                for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
                n.buffer = b; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
                n.connect(f); f.connect(env(at, vol, len)); n.start(t);
            },
        };
    }
    window.SOUND_EFFECTS = { names: Object.keys(RECIPES), play: (name, ctx, out, at) => RECIPES[name](kit(ctx, out, at)) };
})();
