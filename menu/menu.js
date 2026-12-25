// The start menu: a living title screen, the lesson cards and the settings. It steers the game through the hidden lesson list and
// start button in index.html (#launch-level-select, #launch-btn-start), so the game itself knows nothing about how it looks.
(() => {
    const LESSONS = [   // key: as in the lesson list; at: the middle of the card's part of lesson-N.png (630x148)
        { key: 'consonants', no: '1', km: 'ព្យញ្ជនៈគ្រឹះ', en: 'Basic Consonants', sample: 'ក ខ គ ឃ ង', at: 385 },
        { key: 'vowels', no: '2', km: 'ស្រៈនិស្ស័យ', en: 'Dependent Vowels', sample: 'ា ិ ី ុ ូ', at: 350 },
        { key: 'independent_vowels', no: '3', km: 'ស្រៈពេញតួ', en: 'Independent Vowels', sample: 'ឥ ឦ ឧ ឯ ឲ', at: 285 },
        { key: 'subscripts', no: '4', km: 'ជើងព្យញ្ជនៈ', en: 'Consonant Subscripts', sample: 'ខ្មែរ · ភ្នំពេញ', at: 315 },
        { key: 'words', no: '5', km: 'ពាក្យទូទៅ', en: 'Common Words', sample: 'Whole words, one after another', at: 304 },
        { key: 'sentences', no: '6', km: 'កថាខណ្ឌ', en: 'Paragraphs', sample: 'Real text with both kinds of space', at: 392 },
        { key: 'endless', no: '∞', km: 'ផ្សងព្រេងគ្មានទីបញ្ចប់', en: 'Endless Adventure', sample: 'Keep going for as long as you can', at: 418 },
    ];
    const $ = (id) => document.getElementById(id);
    const menu = $('launch-menu-overlay'), curtain = $('menu-curtain'), select = $('launch-level-select'), startBtn = $('launch-btn-start');
    // with animations switched off in the system the picture still lives, as the lessons do, but nothing zooms or sways
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const lessonNow = () => Math.max(0, LESSONS.findIndex((l) => l.key === select.value));
    let page = 'main', leaving = false;
    const picked = { main: 0, lessons: 0, settings: 0, suggest: 0 };

    // ---- the lesson cards -------------------------------------------------------------------------------------------
    const row = $('menu-cards');
    LESSONS.forEach((l, i) => {
        const b = document.createElement('button');
        b.className = 'card'; b.type = 'button'; b.style.setProperty('--at', l.at);
        b.innerHTML = `<i style="background-image:url(menu/lesson-${i + 1}.png)"></i><u>${l.no}</u><em>${l.km}</em>`;
        b.setAttribute('aria-label', `${l.km}, ${l.en}`);
        const slot = document.createElement('div');   // the card, with room under it for the 'recommended' line
        slot.className = 'card-slot'; slot.append(b);
        row.append(slot);
    });
    // ---- the lesson to play next: the one after the furthest lesson finished so far, which the browser remembers -----
    const tip = document.createElement('span');
    tip.className = 'card-tip'; tip.innerHTML = '<b>បានណែនាំ</b> · Recommended';
    let furthest = -1, started = false, finished = null;
    try { furthest = LESSONS.findIndex((l) => l.key === localStorage.getItem('khmer-typing.furthest')); } catch (e) { /* no storage: only until the page closes */ }
    const nextLesson = () => Math.min(furthest + 1, LESSONS.length - 1);
    const recommend = () => row.children[nextLesson()].append(tip);
    recommend();
    window.addEventListener('lesson-complete', (e) => {
        const i = LESSONS.findIndex((l) => l.key === e.detail);
        finished = e.detail;
        if (i <= furthest) return;
        furthest = i; recommend();
        try { localStorage.setItem('khmer-typing.furthest', e.detail); } catch (err) { /* as above */ }
    });

    const items = (p) => [...menu.querySelectorAll(`.menu-page[data-page="${p}"] ${p === 'lessons' ? '.card' : '[data-do]'}`)];

    function pick(i, p = page, sound = true) {
        const list = items(p), n = list.length;
        i = ((i % n) + n) % n;
        if (sound && i !== picked[p]) synth.sfx('move');
        picked[p] = i;
        list.forEach((el, k) => el.classList.toggle('on', k === i));
        if (p === page && !menu.classList.contains('hide')) list[i].focus({ preventScroll: true });
        if (p !== 'lessons') return;
        const l = LESSONS[i];
        $('menu-lesson-km').textContent = l.km; $('menu-lesson-en').textContent = l.en; $('menu-lesson-sample').textContent = l.sample;
        const [a, b] = menu.querySelectorAll('.cards-back'), next = a.classList.contains('on') ? b : a, now = next === a ? b : a;
        const url = `url("menu/lesson-${i + 1}.png")`;
        if (now.style.backgroundImage !== url) { next.style.backgroundImage = url; next.classList.add('on'); now.classList.remove('on'); }
    }
    function go(p) {
        page = p; menu.dataset.page = p;
        menu.querySelectorAll('.menu-page').forEach((el) => { el.inert = el.dataset.page !== p; });
        if (p === 'lessons') picked.lessons = started && finished !== select.value ? lessonNow() : nextLesson();
        if (p === 'settings') showSettings();
        pick(picked[p], p, false);
    }

    // ---- settings: the same switches as in the pause menu ------------------------------------------------------------
    const switches = {
        keyboard: { on: () => $('pause-toggle-keyboard').checked, set: (v) => gameInstance.setKeyboardVisibility(v) },
        zwsp: { on: () => $('pause-toggle-zwsp').checked, set: (v) => gameInstance.setZwsp(v) },
        fullscreen: { on: () => !!document.fullscreenElement, set: (v) => (v ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => {}) },
    };
    // volumes, 0 to 10: ← and → or a click on the bars set one, a click on the name turns it off and on again
    const volumes = {
        music: { get: () => gameMusic.volume, set: (v) => gameMusic.setVolume(v) },
        sound: { get: () => synth.volume, set: (v) => gameInstance.setSoundVolume(v) },
    };
    const before = {};
    function setVolume(name, v) {
        const now = volumes[name].get(); v = Math.max(0, Math.min(10, v));
        if (v === now) return;
        if (!v) before[name] = now;
        volumes[name].set(v); synth.sfx(v ? 'on' : 'off'); showSettings();
    }
    menu.querySelectorAll('.level').forEach((bars) => {
        const at = (e) => { const r = bars.getBoundingClientRect(); setVolume(bars.closest('[data-volume]').dataset.volume, Math.ceil((e.clientX - r.left) / r.width * 10 - 0.2)); };
        bars.addEventListener('pointerdown', (e) => { if (e.button) return; bars.setPointerCapture(e.pointerId); at(e); });
        bars.addEventListener('pointermove', (e) => { if (bars.hasPointerCapture(e.pointerId)) at(e); });
        bars.addEventListener('click', (e) => e.stopPropagation());   // not a click on the name
    });
    function showSettings() {
        menu.querySelectorAll('[data-volume]').forEach((el) => {
            const v = volumes[el.dataset.volume].get();
            el.querySelectorAll('s').forEach((bar, i) => bar.classList.toggle('full', i < v));
            el.querySelector('.percent').textContent = `${v * 10}%`;
        });
        menu.querySelectorAll('[data-switch]').forEach((el) => { const on = switches[el.dataset.switch].on(); el.classList.toggle('yes', on); el.setAttribute('aria-pressed', on); });
    }
    document.addEventListener('fullscreenchange', showSettings);

    // ---- into a lesson: he walks towards the temple, the screen goes dark, the lesson's name shows, the scene opens ---
    /** when the curtain may open: the lesson's scene is drawn (or there is none to wait for), but never later than 30 s */
    async function opened(least) {
        const stage = document.querySelector('.adventure-stage'), frame = () => new Promise((ok) => setTimeout(ok, 16));
        const ready = () => !stage.classList.contains('pixel-loading') && (!window.pixelStage || window.pixelStage.settled());
        while (performance.now() < least + 30000 && (performance.now() < least || !ready())) await frame();
        await frame(); await frame(); await frame();   // on the canvas by now
    }
    function start(i) {
        if (leaving || !window.gameInstance) return;
        synth.sfx('enter');
        leaving = started = true; finished = null; select.value = LESSONS[i].key;
        const l = LESSONS[i], quick = calm.matches;
        curtain.querySelector('b').textContent = l.km; curtain.querySelector('span').textContent = l.no === '∞' ? l.en : `Lesson ${l.no} · ${l.en}`;
        menu.classList.add('leaving'); curtain.classList.add('on'); scene.leave();
        setTimeout(() => {
            startBtn.click(); document.activeElement?.blur();   // the game takes over from here
            const least = performance.now() + (quick ? 300 : 750), slow = setTimeout(() => curtain.classList.add('slow'), 900);
            opened(least).then(() => { clearTimeout(slow); curtain.classList.remove('on', 'slow'); menu.classList.remove('leaving'); leaving = false; });
        }, quick ? 200 : 700);
    }
    const acts = {
        start: () => { synth.sfx('pick'); go('lessons'); }, endless: () => start(LESSONS.length - 1), settings: () => { synth.sfx('pick'); go('settings'); }, back: () => { synth.sfx('back'); go('main'); },
        switch: (el) => { const s = switches[el.dataset.switch], v = !s.on(); if (!v) synth.sfx('off'); s.set(v); if (v) synth.sfx('on'); showSettings(); },
        mute: (el) => { const n = el.dataset.volume; setVolume(n, volumes[n].get() ? 0 : before[n] || 10); },
        play: () => start(picked.lessons),
        suggest: () => { synth.sfx('pick'); go('suggest'); },
        link: (el) => { synth.sfx('pick'); window.open(el.dataset.url, '_blank', 'noopener'); },   // in a new tab, so the game stays open
    };
    function open() {   // from the pause and results screens
        ['pause-overlay', 'level-complete-overlay'].forEach((id) => $(id).classList.add('hide'));
        menu.classList.remove('hide');
        synth.sfx('back');
    }
    menu.addEventListener('click', (e) => {
        const card = e.target.closest('.card'), el = e.target.closest('[data-do]');
        if (card) { const i = items('lessons').indexOf(card); if (card.classList.contains('on')) start(i); else pick(i); } else if (el) acts[el.dataset.do](el);
    });
    menu.addEventListener('mousemove', (e) => {   // pointing at a choice selects it; a card is selected with a click, as it grows
        const el = e.target.closest('[data-do]'), i = el ? items(page).indexOf(el) : -1;
        if (i >= 0 && page !== 'lessons' && i !== picked[page]) pick(i);
        scene.look(e.clientX / innerWidth - 0.5);
    });
    window.addEventListener('keydown', (e) => {   // before the game hears of it
        if (menu.classList.contains('hide') && !leaving) return;
        if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return;
        e.stopImmediatePropagation();
        if (leaving) { e.preventDefault(); return; }
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key] || (e.key === 'Tab' ? (e.shiftKey ? -1 : 1) : 0);
        const volume = /^Arrow(Left|Right)$/.test(e.key) && items(page)[picked[page]].dataset.volume;
        if (volume) setVolume(volume, volumes[volume].get() + step);
        else if (step) pick(picked[page] + step);
        else if (e.repeat) { /* a held key must not start a lesson twice */ }
        else if (e.key === 'Enter' || e.code === 'Space') { if (page === 'lessons') start(picked.lessons); else { const el = items(page)[picked[page]]; acts[el.dataset.do](el); } }
        else if (e.key === 'Escape' || e.key === 'Backspace') { if (page !== 'main') acts.back(); }
        else if (page === 'lessons' && /^Digit[1-6]$/.test(e.code)) pick(+e.code[5] - 1);
        else return;
        e.preventDefault();
    }, true);
    window.addEventListener('keyup', (e) => { if (!menu.classList.contains('hide') || leaving) e.stopImmediatePropagation(); }, true);
    document.querySelectorAll('[data-open-menu]').forEach((b) => b.addEventListener('click', open));

    // ---- the living picture: 664x360 px: Angkor Wat from above with holes where its ponds are, the water
    // that shows through them, and the ledge in front; everything that moves is drawn between and over them ------------
    const scene = (() => {
        const cv = $('menu-scene'), g = cv.getContext('2d'), W = 640, H = 360, EDGE = 12, POND = 299, CX = 424, GATE = 234, HERO = [461, 298], FPS = 24;
        const load = (n) => { const i = new Image(); i.src = `menu/${n}.png`; return i.decode().then(() => i, () => null); };
        let back = null, water = null, front = null, man = null, mist = null, raf = 0, last = 0, t0 = 0, look = 0, lookNow = 0, left = 0, going = false;
        const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
        const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
        const FIRE = ['#8a2c10', '#e0641c', '#ffb43c', '#ffe9a8'];
        function makeMist() {   // a soft bank in fine checker, so it stays pixel art
            const c = document.createElement('canvas'); c.width = 512; c.height = 26; const m = c.getContext('2d'); m.fillStyle = '#c98aa0';
            const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], q = Math.PI * 2 / 512;
            for (let y = 0; y < 26; y++) for (let x = 0; x < 512; x++) { const v = (0.5 + 0.3 * Math.sin(x * q * 3) + 0.25 * Math.sin(x * q * 7 + 2) + 0.12 * Math.sin(x * q * 17 + y * 0.4)) * Math.sin(Math.PI * (y + 0.5) / 26) ** 1.5; if (v > 0.25 + (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16 * 0.75) m.fillRect(x, y, 1, 1); }
            return c;
        }
        function flame(x, y, t, size = 16, wide = 9) {
            const f = Math.sin(t * 9) + Math.sin(t * 14.3 + 1), lean = f > 1 ? 1 : f < -1.1 ? -1 : 0, tall = size + (f > -0.4 ? 1 : 0) + (f > 1 ? 1 : 0);
            for (let k = 0; k < tall; k++) { const u = k / tall, w = Math.max(1, Math.round((1 - u) * wide * (u < 0.15 ? 0.75 : 1))), X = x + (u > 0.5 ? lean : 0); for (let i = 0; i < 4; i++) { const n = i ? w - (i - 1) * 2 : w + 2; if (n > 0) px(X - (n >> 1), y - k, n, 1, FIRE[i]); } }
        }
        function draw(t) {
            if (going && !left) left = t;   // his walk begins with the first frame that shows it
            lookNow += (look - lookNow) * 0.08;
            const far = -EDGE - Math.round(lookNow * 4), near = -EDGE - Math.round(lookNow * 10);
            for (let y = 0; y < water.height; y++) {   // the ponds: each row slides a little, more the nearer it is
                const f = y / water.height; g.drawImage(water, 0, y, W + 2 * EDGE, 1, far + Math.round(Math.sin(t * 1.3 + y * 0.55) * (0.8 + f * 2.4) + Math.sin(t * 0.7 + y * 0.21) * (0.5 + f * 2)), POND + y, W + 2 * EDGE, 1);
            }
            for (let k = 0; k < 60; k++) {   // glints of the sunset
                const s = Math.sin(t * (0.8 + rnd(k + 90)) + k * 2.4); if (s < 0.3) continue; const f = rnd(k + 60); px(rnd(k + 20) * W, POND + 1 + f * 44, 2 + Math.round(s * (2 + f * 6)), 1, s > 0.8 ? '#ffe39a' : '#f7a255');
            }
            g.drawImage(back, far, 0);
            for (let k = 0; k < 34; k++) {   // stars come and go
                const x = rnd(k) * W, y = rnd(k + 50) * 50; const s = Math.sin(t * (0.7 + rnd(k + 9)) + k * 3); if (s > 0.2) px(x, y, 1, 1, s > 0.75 ? '#fff4cf' : '#a64a76');
            }
            for (let k = 0; k < 9; k++) {   // birds going home
                const u = (t * 11 + k * 9 + rnd(k) * 14 + (k > 5 ? 330 : 0)) % 780, x = 690 - u, y = 44 + (k > 5 ? 24 : 0) + rnd(k + 5) * 18 + Math.sin(t * 0.7 + k) * 3 - u * 0.03, up = Math.sin(t * 7 + k * 2);
                px(x, y, 1, 1, '#151030'); px(x - 2, y - (up > 0 ? 1 : 0), 2, 1, '#151030'); px(x + 1, y - (up > 0 ? 1 : 0), 2, 1, '#151030'); if (up > 0.5) { px(x - 3, y - 2, 1, 1, '#151030'); px(x + 3, y - 2, 1, 1, '#151030'); }
            }
            g.globalAlpha = 0.3; for (const [y, v, a] of [[92, 3, 0], [106, -5, 200]]) { const o = ((t * v + a) % 512 + 512) % 512; for (let x = -o; x < W; x += 512) g.drawImage(mist, Math.round(x), y); } g.globalAlpha = 1;
            const gate = 0.5 + 0.5 * Math.sin(t * 6.1) * Math.sin(t * 3.7); g.globalAlpha = 0.12 + gate * 0.12; for (const r of [12, 8, 4]) px(CX + far - r, GATE - r, r * 2, r * 2 - 2, '#ffb43c'); g.globalAlpha = 1;
            g.drawImage(front, near, 0);
            hero(t, near);
            for (let k = 0; k < 22; k++) {   // fireflies
                const s = Math.sin(t * (0.9 + rnd(k + 3) * 0.8) + k * 1.9); if (s < 0) continue; const x = rnd(k + 31) * W + Math.sin(t * 0.31 + k) * 16 + near + EDGE, y = 232 + rnd(k + 71) * 116 + Math.sin(t * 0.47 + k * 2) * 8;
                if (s > 0.5) { g.globalAlpha = 0.4; px(x - 1, y, 3, 1, '#c8e070'); px(x, y - 1, 1, 3, '#c8e070'); g.globalAlpha = 1; } px(x, y, 1, 1, s > 0.5 ? '#f4ffb0' : '#8aa050');
            }
            for (let k = 0; k < 6; k++) { const u = (t * (7 + rnd(k) * 5) + rnd(k + 8) * 500) % 460, x = 30 + rnd(k + 14) * 330 + u * 0.35 + Math.sin(t * 1.7 + k * 2) * 9; if (u < 360) px(x, u, Math.sin(t * 5 + k) > 0 ? 2 : 1, 1, '#302a4e'); }   // leaves
        }
        function hero(t, near) {
            const walk = left ? Math.min(1, (t - left) / 0.8) : 0, x = HERO[0] + near - Math.round(walk * 5), y = HERO[1] - Math.round(walk * 8), step = left ? Math.floor(t * 9) % 2 : 0, breath = !left && Math.sin(t * 2.1) > 0.3 ? 1 : 0;
            const f = 1 + 0.12 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 13.1), fx = x + 21, fy = y + 8 + breath - step;
            g.globalCompositeOperation = 'lighter';   // his light on the stones and in the air
            for (const [r, a] of [[46, 0.035], [34, 0.04], [22, 0.06]]) { g.globalAlpha = a * f; g.fillStyle = '#ff9a48'; g.beginPath(); g.arc(fx, fy - 17, Math.round(r * f), 0, 7); g.fill(); g.beginPath(); g.ellipse(fx - 6, y + 35, Math.round(r * 1.5 * f), Math.round(r * 0.36), 0, 0, 7); g.fill(); }
            g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.45; px(x - 2, y + 35, 24, 2, '#0a0806'); px(x + 1, y + 34, 18, 4, '#0a0806'); g.globalAlpha = 1;
            const LEGS = 24;   // rows above are the body, below the legs; a step is the legs mirrored
            g.save(); if (step) { g.translate(x + 23, 0); g.scale(-1, 1); g.drawImage(man, 0, LEGS - 1, 23, man.height - LEGS + 1, 0, y + LEGS - 1, 23, man.height - LEGS + 1); } else g.drawImage(man, 0, LEGS, man.width, man.height - LEGS, x, y + LEGS, man.width, man.height - LEGS); g.restore();
            g.drawImage(man, 0, 0, man.width, LEGS, x, y + breath - step, man.width, LEGS);
            px(fx, fy - 9, 1, 13, '#5e3e20'); px(fx + 1, fy - 9, 1, 13, '#7e5a30'); px(fx - 1, fy - 9, 4, 1, '#a87c44'); px(fx - 1, fy - 10, 4, 1, '#5e3e20');
            flame(fx, fy - 11, t);
            for (let k = 0; k < 9; k++) { const u = (t * (0.35 + rnd(k) * 0.2) + k / 9) % 1; if (u < 0.9) px(fx + Math.sin(u * 6 + k * 2) * 8 * u, fy - 26 - u * 40, 1, 1, FIRE[u > 0.6 ? 1 : 2]); }
        }
        function frame(now) {
            raf = 0; if (menu.classList.contains('hide') || document.hidden) return;   // costs nothing while a lesson runs
            raf = requestAnimationFrame(frame);
            if (now - last < 1000 / FPS - 4 || menu.dataset.page === 'lessons') return; last = now;
            if (back && water && front && man) draw((now - t0) / 1000);
        }
        const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
        cv.width = W; cv.height = H; mist = makeMist();
        Promise.all(['title-back', 'title-water', 'title-front', 'explorer'].map(load)).then((p) => { [back, water, front, man] = p; t0 = performance.now(); cv.classList.add('ready'); wake(); });
        document.addEventListener('visibilitychange', wake);
        return { wake, look(v) { look = calm.matches ? 0 : v; }, leave() { going = true; }, stay() { going = false; left = 0; } };
    })();

    // shown and hidden by the class 'hide', whoever sets it
    const shown = () => {
        const on = !menu.classList.contains('hide'); menu.inert = !on;
        if (on) { scene.stay(); go('main'); scene.wake(); }
    };
    new MutationObserver((l) => { if (l.some((m) => /\bhide\b/.test(m.oldValue || '') !== menu.classList.contains('hide'))) shown(); }).observe(menu, { attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
    pick(0, 'lessons'); shown();
    window.titleMenu = { open, go, start };
})();
