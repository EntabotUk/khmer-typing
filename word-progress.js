// Colours the letters and vowels of a word sign as they are typed.
//
// A browser can only colour a whole Khmer cluster: in ខ្មែ the vowel is drawn in front of the letter and the subscript
// under it, all as one unit. So the word is drawn on a canvas, and every dot of it is given to the key that adds it: the
// cluster is drawn as it looks after each key (ខ, then ខ្ម, then ខ្មែ), each of these is laid over the finished
// cluster where it fits best, and what a drawing covers first belongs to its key.
const WordProgress = (() => {
    const RES = 3;             // canvas dots per css pixel
    const ROOM = 14;           // css px around the word for parts that reach past its line, such as low vowels
    const COENG = '\u17D2';    // the subscript key: it shows nothing until the letter after it is typed
    const cache = new Map();

    const isBase = (c) => c >= '\u1780' && c <= '\u17B3';

    // [{ text, from, ends: [letters typed after each key] }] : the clusters of a word, and the keys that build each
    function clustersOf(strokes) {
        const out = [];
        let prev = '';
        strokes.forEach((stroke, k) => {
            for (const c of stroke) {
                if (!out.length || (isBase(c) && prev !== COENG)) out.push({ text: '', steps: [] });
                const cluster = out[out.length - 1];
                cluster.text += c;
                const last = cluster.steps[cluster.steps.length - 1];
                if (last && last.key === k) last.text = cluster.text;
                else cluster.steps.push({ key: k, text: cluster.text });
                prev = c;
            }
        });
        return out;
    }

    // For every dot of the drawn word: how strong it is, and the number of the key it belongs to
    function build(strokes, font, height) {
        const word = strokes.join('');
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.font = font;
        const m = ctx.measureText(word);
        const side = ROOM;
        const w = Math.ceil((m.width + side * 2) * RES), h = Math.ceil((height + side * 2) * RES);
        const baseline = side + (height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
        canvas.width = w; canvas.height = h;
        const draw = (text, x) => {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.setTransform(RES, 0, 0, RES, 0, 0);
            ctx.font = font;
            ctx.fillStyle = '#fff';
            ctx.fillText(text, x, baseline);
            const px = ctx.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h);
            for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3];
            return a;
        };
        const owner = new Uint8Array(w * h).fill(255);
        const alpha = draw(word, side);
        let before = '';
        for (const { text, steps } of clustersOf(strokes)) {
            const x = side + ctx.measureText(before).width;
            const full = draw(text, x);
            const reach = Math.ceil(ctx.measureText(text).width * RES);
            before += text;
            for (const step of steps) {
                if (step.text.endsWith(COENG)) continue;
                const last = step.text === text;
                const part = last ? full : draw(step.text, x);
                let shift = 0;
                if (!last) {
                    // slide the drawing along until it lies on the finished cluster as fully as it can
                    const dots = [];
                    for (let y = 0; y < h; y += 2) for (let q = 0; q < w; q += 2) if (part[y * w + q] > 128) dots.push(q, y);
                    let best = -1;
                    for (let s = -RES; s <= reach; s++) {
                        let hit = 0;
                        for (let i = 0; i < dots.length; i += 2) {
                            const q = dots[i] + s;
                            if (q >= 0 && q < w && full[dots[i + 1] * w + q] > 128) hit++;
                        }
                        if (hit > best) { best = hit; shift = s; }
                    }
                }
                for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) {
                    if (part[y * w + q] < (last ? 1 : 60)) continue;
                    for (let dy = last ? 0 : -1; dy <= (last ? 0 : 1); dy++) for (let dx = last ? 0 : -1; dx <= (last ? 0 : 1); dx++) {
                        const Y = y + dy, X = q + shift + dx;
                        if (Y < 0 || Y >= h || X < 0 || X >= w) continue;
                        const i = Y * w + X;
                        if (full[i] && owner[i] === 255) owner[i] = step.key;
                    }
                }
            }
        }
        return { w, h, side, alpha, owner };
    }

    function prepare(label, strokes) {
        const cs = getComputedStyle(label);
        const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const height = label.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        const loaded = document.fonts ? document.fonts.check(font, strokes.join('')) : true;
        const id = `${loaded}|${font}|${height}|${strokes.join('|')}`;
        if (!cache.has(id)) cache.set(id, build(strokes, font, height));
        return { map: cache.get(id), cs };
    }

    const rgb = (color) => color.match(/[\d.]+/g).slice(0, 3).map(Number);

    // Show the first `done` keys of the word in the "typed" colour
    function paint(label, strokes, done) {
        const { map, cs } = prepare(label, strokes);
        let canvas = label.querySelector('canvas');
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.className = 'word-progress';
            canvas.width = map.w; canvas.height = map.h;
            canvas.style.width = `${map.w / RES}px`;
            canvas.style.height = `${map.h / RES}px`;
            canvas.style.left = `${parseFloat(cs.paddingLeft) - map.side}px`;
            canvas.style.top = `${parseFloat(cs.paddingTop) - map.side}px`;
            label.dataset.color = cs.color;
            label.appendChild(canvas);
            label.classList.add('in-progress');   // the canvas now shows the word in place of the text
        }
        const plain = rgb(label.dataset.color), typed = rgb(getComputedStyle(canvas).color);
        const ctx = canvas.getContext('2d'), img = ctx.createImageData(map.w, map.h);
        for (let i = 0; i < map.alpha.length; i++) {
            if (!map.alpha[i]) continue;
            const c = map.owner[i] < done ? typed : plain;
            img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = map.alpha[i];
        }
        ctx.putImageData(img, 0, 0);
    }

    return { prepare, paint };
})();
