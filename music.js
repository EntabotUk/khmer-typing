// Background music: one track for the menu, one for the early lessons, one for the temple lessons, one for Endless.
// Each file is a loop with half a second more of itself on both sides, so it repeats without a gap. A track is
// fetched when it is first needed. The browser allows sound only after the first click or key: it starts then.
(() => {
    const FILES = { menu: 'menu', consonants: 'village', vowels: 'village', independent_vowels: 'village', subscripts: 'temple', words: 'temple', sentences: 'temple', endless: 'endless' };
    const FULL = 0.32, LOW = 0.12, EDGE = 0.5, KEY = 'khmer-typing.music';
    const $ = (id) => document.getElementById(id), hidden = (id) => $(id).classList.contains('hide');
    const loaded = {};
    let ctx = null, now = null, enabled = true;
    try { enabled = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* no storage: on */ }

    const level = () => (hidden('launch-menu-overlay') && !(hidden('pause-overlay') && hidden('level-complete-overlay')) ? LOW : FULL);   // softer behind the pause and results screens
    const wanted = () => FILES[hidden('launch-menu-overlay') ? gameInstance.currentLesson : 'menu'];
    const fade = (g, to, secs) => { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(to, t, secs / 3); };
    const load = (name) => loaded[name] || (loaded[name] = fetch(`assets/music/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).catch((e) => { delete loaded[name]; throw e; }));

    function stop(secs) {
        if (!now) return;
        const old = now; now = null;
        if (old.src) { fade(old.gain, 0, secs); old.src.stop(ctx.currentTime + secs * 2); }
    }
    /** plays what the screen asks for; called whenever a screen, the lesson or the switch changes */
    function update() {
        if (!ctx || !window.gameInstance) return;
        if (!enabled || document.hidden) { stop(0.3); return; }
        const name = wanted();
        if (now && now.name === name) { if (now.src) fade(now.gain, level(), 0.6); return; }
        stop(1);
        const mine = now = { name };
        load(name).then((buffer) => {
            for (const k in loaded) if (k !== name) delete loaded[k];   // the browser keeps the file; the unpacked sound is large
            if (now !== mine) return;
            mine.gain = ctx.createGain(); mine.gain.gain.value = 0; mine.gain.connect(ctx.destination);
            mine.src = ctx.createBufferSource(); mine.src.buffer = buffer; mine.src.loop = true; mine.src.loopStart = EDGE; mine.src.loopEnd = buffer.duration - EDGE;
            mine.src.connect(mine.gain); mine.src.start(0, EDGE); fade(mine.gain, level(), 1.5);
        }).catch(() => { if (now === mine) now = null; });   // no music is no reason to stop the game
    }
    function wake() {
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        ['pointerdown', 'keydown'].forEach((t) => window.removeEventListener(t, wake, true));
        update();
    }
    ['pointerdown', 'keydown'].forEach((t) => window.addEventListener(t, wake, true));
    ['launch-menu-overlay', 'pause-overlay', 'level-complete-overlay'].forEach((id) => new MutationObserver(update).observe($(id), { attributes: true, attributeFilter: ['class'] }));
    document.addEventListener('visibilitychange', update);

    const box = $('pause-toggle-music');
    function set(on) {
        enabled = on; box.checked = on;
        try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* until the page closes */ }
        update();
    }
    box.checked = enabled;
    box.addEventListener('change', () => { set(box.checked); synth.sfx(box.checked ? 'on' : 'off'); });
    window.gameMusic = { set, update, get on() { return enabled; }, get playing() { return now && now.src ? now.name : null; }, get level() { return now && now.gain ? now.gain.gain.value : 0; } };
})();
