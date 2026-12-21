// Generates the game's pixel-art sprites as crisp SVG files in assets/sprites/.
// Every sprite is original art drawn here as text grids: one character = one pixel.
// Run with:  node tools/make-sprites.js
//
// Animated sprites are horizontal sheets (frame 0, frame 1, ...). The CSS shows one
// frame at a time and steps through them with `steps(n)` animations.

const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'assets', 'sprites');
fs.mkdirSync(OUT, { recursive: true });

// Turn frames (arrays of equal-length strings) into one SVG sheet.
function sheet(name, frames, palette) {
    const h = frames[0].length;
    const w = frames[0][0].length;
    const rects = [];
    frames.forEach((rows, f) => {
        if (rows.length !== h) throw new Error(`${name} frame ${f}: ${rows.length} rows, expected ${h}`);
        rows.forEach((row, y) => {
            if (row.length !== w) throw new Error(`${name} frame ${f} row ${y}: width ${row.length}, expected ${w}`);
            // Merge runs of the same colour into one rect to keep files small
            let x = 0;
            while (x < w) {
                const c = row[x];
                let run = 1;
                while (x + run < w && row[x + run] === c) run++;
                if (c !== '.') {
                    if (!palette[c]) throw new Error(`${name}: no colour for "${c}"`);
                    rects.push(`<rect x="${f * w + x}" y="${y}" width="${run}" height="1" fill="${palette[c]}"/>`);
                }
                x += run;
            }
        });
    });
    write(name, w * frames.length, h, rects.join(''));
    return { w, h, frames: frames.length };
}

function write(name, w, h, body) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${body}</svg>\n`;
    fs.writeFileSync(path.join(OUT, `${name}.svg`), svg);
    console.log(`${name}.svg  ${w}x${h}`);
}

// Small seeded random generator so the backgrounds come out the same every run
function rng(seed) {
    return () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
    };
}

// ---------------------------------------------------------------- Explorer
// 16x16 frames: idle (2, torch flicker) then run (4)
const explorerPalette = {
    H: '#5d4037', h: '#8d6e63', S: '#ffd59a', s: '#e0a96d', E: '#1b1b1b',
    K: '#d7ccc8', k: '#a1887f', B: '#3e2723', b: '#ffd54f', P: '#6d4c41', O: '#2d1b14',
    T: '#8d6e63', F: '#ff6d00', f: '#ffd000', r: '#ff3d00'
};
const exTop = [
    '................',
    '.....HHHHH......',
    '....HHHHHHH.....',
    '..hhhhhhhhhhh...',
    '....SSSSSSS.....',
    '....SSSSSES.....',
    '....sSSSSSS.....',
    '.....SSSSS......',
    '....KKKKKKK.....',
    '...KKKkKKKKSSTT.',
    '...KKkKKKKK..T..',
    '...SKKKKKKK..T..',
    '....BBBbBBB.....'
];
const flameA = ['.............f..', '............fFf.', '............rFr.'];
const flameB = ['..............f.', '............fFf.', '.............Fr.'];
// Put the flame on the rows just above the torch (rows 6-8, right side)
function withFlame(top, flame) {
    const rows = top.slice();
    for (let i = 0; i < 3; i++) {
        const r = rows[6 + i].split('');
        flame[i].split('').forEach((c, x) => { if (c !== '.') r[x] = c; });
        rows[6 + i] = r.join('');
    }
    return rows;
}
const legsStand = ['....PPP.PPP.....', '....PP...PP.....', '...OOO..OOO.....'];
const legsSpread = ['....PPP..PP.....', '...PP.....PP....', '..OOO......OO...'];
const legsTogether = ['....PPPPPP......', '.....PPPP.......', '.....OOOO.......'];
const legsSpread2 = ['....PP..PPP.....', '....PP.....PP...', '...OO......OOO..'];
const explorer = sheet('explorer', [
    [...withFlame(exTop, flameA), ...legsStand],
    [...withFlame(exTop, flameB), ...legsStand],
    [...withFlame(exTop, flameA), ...legsSpread],
    [...withFlame(exTop, flameB), ...legsTogether],
    [...withFlame(exTop, flameA), ...legsSpread2],
    [...withFlame(exTop, flameB), ...legsTogether]
], explorerPalette);

// ---------------------------------------------------------------- Robot sentinel (2 frames)
const robotPalette = { G: '#90a4ae', g: '#546e7a', D: '#263238', R: '#ff1744', r: '#7f0000', A: '#ffd000', a: '#8d6e00', W: '#eceff1' };
sheet('robot', [[
    '.......A........',
    '.......D........',
    '...DDDDDDDDDD...',
    '...DGWGGGGGGD...',
    '...DGRRGGRRGD...',
    '...DGRRGGRRGD...',
    '...DGGGGGGGGD...',
    '...DGgDgDgDGD...',
    '...DDDDDDDDDD...',
    '.DDDGGGGGGGGDDD.',
    '.DgDGGgGGgGGDgD.',
    '.DgDGGGGGGGGDgD.',
    '..DDDDDDDDDDDD..',
    '....DGD..DGD....',
    '....DGD..DGD....',
    '...DDDD..DDDD...'
], [
    '.......a........',
    '.......D........',
    '...DDDDDDDDDD...',
    '...DGWGGGGGGD...',
    '...DGGGGGGGGD...',
    '...DGrrGGrrGD...',
    '...DGGGGGGGGD...',
    '...DGgDgDgDGD...',
    '...DDDDDDDDDD...',
    '.DDDGGGGGGGGDDD.',
    '.DgDGGgGGgGGDgD.',
    '.DgDGGGGGGGGDgD.',
    '..DDDDDDDDDDDD..',
    '...DGD....DGD...',
    '...DGD....DGD...',
    '..DDDD....DDDD..'
]], robotPalette);

// ---------------------------------------------------------------- Crate (2 frames: glint moves)
const cratePalette = { d: '#3e2723', W: '#a1887f', w: '#6d4c41', Y: '#ffd54f', Z: '#fff8e1' };
const crateBase = [
    'dddddddddddddddd',
    'dWWWWWWWWWWWWWWd',
    'dWYwWWWWWWWWwYWd',
    'dWWwwWWWWWWwwWWd',
    'dWWWwwWWWWwwWWWd',
    'dWWWWwwWWwwWWWWd',
    'dWWWWWwwwwWWWWWd',
    'dWWWWWWwwWWWWWWd',
    'dWWWWWWwwWWWWWWd',
    'dWWWWWwwwwWWWWWd',
    'dWWWWwwWWwwWWWWd',
    'dWWWwwWWWWwwWWWd',
    'dWWwwWWWWWWwwWWd',
    'dWYwWWWWWWWWwYWd',
    'dWWWWWWWWWWWWWWd',
    'dddddddddddddddd'
];
function glint(rows, x, y) {
    const out = rows.slice();
    const r = out[y].split('');
    r[x] = 'Z';
    out[y] = r.join('');
    return out;
}
sheet('crate', [glint(crateBase, 2, 1), glint(glint(crateBase, 13, 14), 12, 14)], cratePalette);

// ---------------------------------------------------------------- Spikes (2 frames: tips glint)
const spikePalette = { R: '#ff1744', r: '#b71c1c', D: '#4a0000', Z: '#ffcdd2' };
sheet('spikes', [[
    '...Z.......Z.......Z....',
    '...R.......R.......R....',
    '..rRR.....rRR.....rRR...',
    '..rRR.....rRR.....rRR...',
    '.rrRRR...rrRRR...rrRRR..',
    '.rrRRR...rrRRR...rrRRR..',
    'rrrRRRR.rrrRRRR.rrrRRRR.',
    'DDDDDDDDDDDDDDDDDDDDDDDD'
], [
    '...R.......Z.......R....',
    '...R.......R.......R....',
    '..rRR.....rRR.....rRZ...',
    '..rRR.....rRR.....rRR...',
    '.rrRRR...rrRRR...rrRRR..',
    '.rrRRR...rrRRR...rrRRR..',
    'rrrRRRR.rrrRRRR.rrrRRRR.',
    'DDDDDDDDDDDDDDDDDDDDDDDD'
]], spikePalette);

// ---------------------------------------------------------------- Stone golem (word lessons, 2 frames)
const golemPalette = { D: '#1c2a26', G: '#546e7a', g: '#37474f', M: '#43a047', m: '#2e7d32', C: '#00e5ff', c: '#006064', Y: '#ffd000' };
sheet('golem', [[
    '....MMm....mMM..',
    '...DDDDDDDDDDDD.',
    '...DGGGGGGGGGGD.',
    '...DGCCGGGGCCGD.',
    '...DGCCGGGGCCGD.',
    '...DGGGGYGGGGGD.',
    '...DGGGGYYGGGGD.',
    '.DDDGgggggggGGDDD',
    '.DgDGGGGGGYGGGDgD',
    '.DgDGGGGGGYYGGDgD',
    '.DgDGGGGGGGGGGDgD',
    '..DDGGGGGGGGGGDD.',
    '....DDDDDDDDDDD..',
    '....DgggD.DgggD..',
    '....DgggD.DgggD..',
    '...DDDDDD.DDDDDD.',
    '.................',
    '.................'
].map(r => r.slice(0, 17)), [
    '....MMm....mMM...',
    '.................',
    '...DDDDDDDDDDDD..',
    '...DGGGGGGGGGGD..',
    '...DGccGGGGccGD..',
    '...DGCCGGGGCCGD..',
    '...DGGGGYGGGGGD..',
    '...DGGGGYYGGGGD..',
    '.DDDGgggggggGGDDD',
    '.DgDGGGGGGYGGGDgD',
    '.DgDGGGGGGYYGGDgD',
    '.DgDGGGGGGGGGGDgD',
    '..DDGGGGGGGGGGDD.',
    '....DDDDDDDDDDD..',
    '....DgggD.DgggD..',
    '....DgggD.DgggD..',
    '...DDDDDD.DDDDDD.',
    '.................'
]].map(f => f.map(r => r.padEnd(17, '.').slice(0, 17))), golemPalette);

// ---------------------------------------------------------------- Coin (4-frame spin)
const coinPalette = { o: '#8a6500', Y: '#ffd000', y: '#fff3b0' };
sheet('coin', [[
    '..oooo..',
    '.oYYYYo.',
    'oYyYYYYo',
    'oYyYYYYo',
    'oYyYYYYo',
    'oYYYYYYo',
    '.oYYYYo.',
    '..oooo..'
], [
    '...oo...',
    '..oYYo..',
    '..oyYo..',
    '..oyYo..',
    '..oyYo..',
    '..oYYo..',
    '..oYYo..',
    '...oo...'
], [
    '...oo...',
    '...oo...',
    '...yo...',
    '...yo...',
    '...yo...',
    '...oo...',
    '...oo...',
    '...oo...'
], [
    '...oo...',
    '..oYYo..',
    '..oYyo..',
    '..oYyo..',
    '..oYyo..',
    '..oYYo..',
    '..oYYo..',
    '...oo...'
]], coinPalette);

// ---------------------------------------------------------------- Sad face bubble (2 frames: tear drops)
const facePalette = { D: '#1b1b1b', Y: '#ffe082', y: '#ffb300', B: '#40c4ff', W: '#ffffff' };
sheet('sad-face', [[
    '...DDDD...',
    '..DYYYYD..',
    '.DYDYYDYD.',
    'DYYDYYDYYD',
    'DYYYYYYYYD',
    'DYYYDDYYYD',
    'DYYDYYDYYD',
    '.DYYYYYYD.',
    '..DyyyyD..',
    '...DDDD...'
], [
    '...DDDD...',
    '..DYYYYD..',
    '.DYDYYDYD.',
    'DYYDYYDYYD',
    'DYYBYYBYYD',
    'DYYBDDBYYD',
    'DYYDYYDYYD',
    '.DYYYYYYD.',
    '..DyyyyD..',
    '...DDDD...'
]], facePalette);

// ---------------------------------------------------------------- Backgrounds
// Each background tile is drawn on a coarse grid and repeats horizontally.

// Sky: scattered stars (the CSS twinkles fireflies on top)
(() => {
    const W = 256, H = 60, r = rng(7);
    const rects = [];
    for (let i = 0; i < 70; i++) {
        const x = Math.floor(r() * W), y = Math.floor(r() * H * 0.7);
        const c = r() < 0.3 ? '#cfd8dc' : '#607d8b';
        rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`);
    }
    // A blocky moon
    const moon = ['..ooo..', '.ooooo.', 'oooo..o', 'ooo....', 'oooo..o', '.ooooo.', '..ooo..'];
    moon.forEach((row, y) => row.split('').forEach((c, x) => {
        if (c === 'o') rects.push(`<rect x="${200 + x}" y="${8 + y}" width="1" height="1" fill="#e0e0c8"/>`);
    }));
    write('bg-sky', W, H, rects.join(''));
})();

// Temples: stepped Angkor-style towers
(() => {
    const W = 256, H = 48;
    const rects = [];
    const dark = '#0b1a1d', mid = '#12262b';
    function tower(cx, base, height, w) {
        // Tiers get narrower towards the top
        let y = H;
        let width = w;
        const tierH = Math.max(3, Math.floor(height / (w / 2)));
        while (width > 1 && y > H - height) {
            rects.push(`<rect x="${cx - Math.floor(width / 2)}" y="${y - tierH}" width="${width}" height="${tierH}" fill="${dark}"/>`);
            // Light edge on each tier for depth
            rects.push(`<rect x="${cx - Math.floor(width / 2)}" y="${y - tierH}" width="${width}" height="1" fill="${mid}"/>`);
            y -= tierH;
            width -= 2;
        }
        rects.push(`<rect x="${cx}" y="${y - 3}" width="1" height="3" fill="${dark}"/>`);
    }
    tower(30, 0, 26, 14);
    tower(60, 0, 20, 10);
    tower(128, 0, 40, 20);
    tower(104, 0, 28, 14);
    tower(152, 0, 28, 14);
    tower(210, 0, 22, 12);
    rects.push(`<rect x="0" y="${H - 4}" width="${W}" height="4" fill="${dark}"/>`);
    // Gallery walls between towers
    rects.push(`<rect x="90" y="${H - 10}" width="76" height="6" fill="${dark}"/>`);
    for (let x = 92; x < 166; x += 4) rects.push(`<rect x="${x}" y="${H - 12}" width="2" height="2" fill="${dark}"/>`);
    write('bg-temples', W, H, rects.join(''));
})();

// Jungle: blocky trees with round canopies
(() => {
    const W = 256, H = 56, r = rng(21);
    const rects = [];
    const leaf = '#0e2a20', leafLight = '#174433', trunk = '#0a1a14';
    for (let i = 0; i < 9; i++) {
        const cx = Math.floor(i * 29 + r() * 12), top = Math.floor(10 + r() * 18), rad = Math.floor(6 + r() * 6);
        rects.push(`<rect x="${cx - 1}" y="${top}" width="3" height="${H - top}" fill="${trunk}"/>`);
        for (let y = -rad; y <= rad; y++) {
            for (let x = -rad - 2; x <= rad + 2; x++) {
                if ((x * x) / ((rad + 2) * (rad + 2)) + (y * y) / (rad * rad) <= 1) {
                    const c = y < -rad / 2 && x < 0 ? leafLight : leaf;
                    rects.push(`<rect x="${(cx + x + W) % W}" y="${top + y}" width="1" height="1" fill="${c}"/>`);
                }
            }
        }
    }
    // Undergrowth along the bottom
    for (let x = 0; x < W; x += 2) {
        const h = 3 + Math.floor(r() * 5);
        rects.push(`<rect x="${x}" y="${H - h}" width="2" height="${h}" fill="${leaf}"/>`);
    }
    write('bg-jungle', W, H, rects.join(''));
})();

// Vines hanging from the top edge
(() => {
    const W = 256, H = 40, r = rng(99);
    const rects = [];
    rects.push(`<rect x="0" y="0" width="${W}" height="3" fill="#06100d"/>`);
    for (let x = 0; x < W; x += 6 + Math.floor(r() * 8)) {
        const len = 3 + Math.floor(r() * 16);
        rects.push(`<rect x="${x}" y="0" width="1" height="${len}" fill="#0b2117"/>`);
        for (let y = 4; y < len; y += 4 + Math.floor(r() * 3)) {
            const side = r() < 0.5 ? -1 : 1;
            rects.push(`<rect x="${x + side}" y="${y}" width="1" height="2" fill="#1b5e20"/>`);
        }
        rects.push(`<rect x="${x}" y="${len}" width="1" height="1" fill="#2e7d32"/>`);
    }
    write('bg-vines', W, H, rects.join(''));
})();

// Floor tile: stone bricks with a gold edge
(() => {
    const rows = [
        'GGGGGGGGGGGGGGGG',
        'gggggggggggggggg',
        'SSSSSSSdSSSSSSSd',
        'SsSSSSSdSsSSSSSd',
        'SSSSSSSdSSSSSSSd',
        'dddddddddddddddd',
        'SSSdSSSSSSSdSSSS',
        'SSSdSSsSSSSdSSsS',
        'dddddddddddddddd'
    ];
    sheet('floor', [rows], { G: '#d4af37', g: '#8d6e00', S: '#2e3b33', s: '#3d4f44', d: '#141b17' });
})();

// Pillar: stacked mossy stone blocks
(() => {
    const block = [
        'dddddddddddd',
        'dSSSSSSSSSsd',
        'dSsSSSSSSSsd',
        'dSSSSSSMSSsd',
        'dSSSSSMMSSsd',
        'dSSSSSSSSSsd'
    ];
    const cap = ['dddddddddddd', 'dCCCCCCCCCCd', 'dccccccccccd'];
    const rows = [...cap];
    for (let i = 0; i < 7; i++) rows.push(...block);
    rows.push('dddddddddddd');
    sheet('pillar', [rows], { d: '#141b17', S: '#2f3e36', s: '#1f2a24', M: '#43a047', C: '#3a4a40', c: '#27332c' });
})();

// ================================================================ Themed scenes
// Lesson 5 is set inside temple ruins, lesson 6 under the Tonle Sap lake, and the
// endless lesson rotates through jungle, temple and lake.

// Pad hand-drawn rows to a fixed width so small slips don't break the sheet
const fit = (rows, w = 16, h = 16) => {
    const out = rows.map(r => r.padEnd(w, '.').slice(0, w));
    while (out.length < h) out.push('.'.repeat(w));
    return out.slice(0, h);
};

// ---------------------------------------------------------------- Bat (2 frames: wings up, down)
sheet('bat', [fit([
    '................',
    '................',
    '.P............P.',
    '.PP..........PP.',
    '.PPP........PPP.',
    '.PPPP..DD..PPPP.',
    '.PPPPPDDDDPPPPP.',
    '..PPPDRDDRDPPP..',
    '...ppDDDDDDpp...',
    '.....DWDDWD.....',
    '......DDDD......',
    '.......DD.......'
]), fit([
    '................',
    '................',
    '................',
    '................',
    '................',
    '.......DD.......',
    '......DDDD......',
    '.....DRDDRD.....',
    '..ppPDDDDDDPpp..',
    '.PPPPDWDDWDPPPP.',
    'PPPP..DDDD..PPPP',
    'PPP....DD....PPP',
    'PP............PP'
])], { D: '#1a1022', P: '#5e3a78', p: '#3b2350', R: '#ff1744', W: '#ffffff' });

// ---------------------------------------------------------------- Fish (2 frames: tail flick)
sheet('fish', [fit([
    '................',
    '................',
    '................',
    '.......FF.......',
    '.....ooooooo....',
    '...ooOOOOOOOo..F',
    '..oOWEOOYOOOOoFF',
    '.oOOEEOOYOOOOOFF',
    '.oOOOOOOYOOOOoFF',
    '..oOOOOOOOOOo..F',
    '...ooOOOOOoo....',
    '.....oooooo.....',
    '.......FF.......'
]), fit([
    '................',
    '................',
    '................',
    '.......FF.......',
    '.....ooooooo....',
    '...ooOOOOOOOo...',
    '..oOWEOOYOOOOo.F',
    '.oOOEEOOYOOOOOFF',
    '.oOOOOOOYOOOOoFF',
    '..oOOOOOOOOOoFFF',
    '...ooOOOOOoo..FF',
    '.....oooooo.....',
    '.......FF.......'
])], { O: '#ffa726', o: '#e65100', Y: '#fff3b0', E: '#111111', W: '#ffffff', F: '#ff7043' });

// ---------------------------------------------------------------- Crab (2 frames: claws snap)
sheet('crab', [fit([
    '................',
    '................',
    '................',
    '..RR........RR..',
    '.RrRR......RRrR.',
    '.RRR........RRR.',
    '..R..........R..',
    '..R..W....W..R..',
    '..RR.E....E.RR..',
    '...RRRRRRRRRR...',
    '..RRRRRRRRRRRR..',
    '.RRrRRRRRRRRrRR.',
    '..RRRRRRRRRRRR..',
    '...rRrRrrRrRr...',
    '..r.r.r..r.r.r..',
    '.r..r......r..r.'
]), fit([
    '................',
    '................',
    '.RR..........RR.',
    'RrR..........RrR',
    'RR............RR',
    '.RRR........RRR.',
    '..R..........R..',
    '..R..W....W..R..',
    '..RR.E....E.RR..',
    '...RRRRRRRRRR...',
    '..RRRRRRRRRRRR..',
    '.RRrRRRRRRRRrRR.',
    '..RRRRRRRRRRRR..',
    '...rRrRrrRrRr...',
    '.r..r.r..r.r..r.',
    '..r..r....r..r..'
])], { R: '#e53935', r: '#8e1b1b', W: '#ffffff', E: '#111111' });

// ---------------------------------------------------------------- Jellyfish (2 frames: tentacles sway)
const jellyTop = [
    '................',
    '.....JJJJJJ.....',
    '...JJjJJJJJJJ...',
    '..JJjJJJJJJJJJ..',
    '..JJJJJJJJJJJJ..',
    '..JJWEJJJJWEJJ..',
    '..JJJJJJJJJJJJ..',
    '..KKKKKKKKKKKK..'
];
sheet('jelly', [fit([...jellyTop,
    '...K..K..K..K...',
    '..K..K..K..K....',
    '...K..K..K..K...',
    '..K..K..K..K....',
    '...K..K..K..K...',
    '....K..K..K..K..'
]), fit([...jellyTop,
    '...K..K..K..K...',
    '....K..K..K..K..',
    '...K..K..K..K...',
    '....K..K..K..K..',
    '...K..K..K..K...',
    '..K..K..K..K....'
])], { J: '#f48fb1', j: '#fce4ec', K: '#ce93d8', W: '#ffffff', E: '#311b2e' });

// ---------------------------------------------------------------- Temple interior backgrounds
// Back wall: sandstone blocks with Angkor-style balustered windows
(() => {
    const W = 256, H = 60;
    const rects = [];
    const stone = '#3a2e24', light = '#4a3b2e', mortar = '#211912', dark = '#0d0907', baluster = '#5a4836';
    rects.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${stone}"/>`);
    for (let y = 0; y < H; y += 6) {
        rects.push(`<rect x="0" y="${y}" width="${W}" height="1" fill="${mortar}"/>`);
        const off = (y / 6) % 2 ? 8 : 0;
        for (let x = off; x < W; x += 16) {
            rects.push(`<rect x="${x}" y="${y}" width="1" height="6" fill="${mortar}"/>`);
            rects.push(`<rect x="${x + 1}" y="${y + 1}" width="14" height="1" fill="${light}"/>`);
        }
    }
    // Windows with round balusters, as in Angkor galleries
    for (let wx = 20; wx < W; wx += 64) {
        rects.push(`<rect x="${wx - 2}" y="10" width="28" height="30" fill="${mortar}"/>`);
        rects.push(`<rect x="${wx}" y="12" width="24" height="26" fill="${dark}"/>`);
        for (let bx = wx + 2; bx < wx + 24; bx += 5) {
            rects.push(`<rect x="${bx}" y="12" width="2" height="26" fill="${baluster}"/>`);
            for (let by = 14; by < 38; by += 4) rects.push(`<rect x="${bx - 1}" y="${by}" width="4" height="1" fill="${baluster}"/>`);
        }
    }
    write('bg-temple-wall', W, H, rects.join(''));
})();

// Columns with carved capitals and wall torches between them
(() => {
    const W = 256, H = 48;
    const rects = [];
    const col = '#2b211a', edge = '#45372b', flame = '#ff9800', flameHot = '#ffeb3b';
    for (let cx = 0; cx < W; cx += 64) {
        rects.push(`<rect x="${cx + 4}" y="4" width="10" height="${H - 4}" fill="${col}"/>`);
        rects.push(`<rect x="${cx + 4}" y="4" width="2" height="${H - 4}" fill="${edge}"/>`);
        rects.push(`<rect x="${cx + 2}" y="2" width="14" height="3" fill="${edge}"/>`);
        rects.push(`<rect x="${cx + 2}" y="${H - 3}" width="14" height="3" fill="${edge}"/>`);
        // Torch on the wall half-way between columns
        const tx = cx + 40;
        rects.push(`<rect x="${tx}" y="20" width="2" height="6" fill="#5d4037"/>`);
        rects.push(`<rect x="${tx - 1}" y="17" width="4" height="3" fill="${flame}"/>`);
        rects.push(`<rect x="${tx}" y="15" width="2" height="3" fill="${flameHot}"/>`);
    }
    write('bg-temple-columns', W, H, rects.join(''));
})();

// Rubble: fallen blocks along the floor
(() => {
    const W = 256, H = 56, r = rng(5);
    const rects = [];
    for (let i = 0; i < 10; i++) {
        const x = Math.floor(i * 26 + r() * 10), w = 6 + Math.floor(r() * 8), h = 3 + Math.floor(r() * 5);
        rects.push(`<rect x="${x}" y="${H - h}" width="${w}" height="${h}" fill="#2a2019"/>`);
        rects.push(`<rect x="${x}" y="${H - h}" width="${w}" height="1" fill="#3f3226"/>`);
    }
    write('bg-temple-rubble', W, H, rects.join(''));
})();

// Ceiling with tree roots pushing through, as in jungle-swallowed temples
(() => {
    const W = 256, H = 40, r = rng(42);
    const rects = [];
    rects.push(`<rect x="0" y="0" width="${W}" height="5" fill="#1a130e"/>`);
    rects.push(`<rect x="0" y="5" width="${W}" height="1" fill="#3a2e24"/>`);
    for (let x = 3; x < W; x += 10 + Math.floor(r() * 14)) {
        let cx = x;
        const len = 6 + Math.floor(r() * 26);
        for (let y = 5; y < len; y++) {
            if (r() < 0.25) cx += r() < 0.5 ? -1 : 1;
            rects.push(`<rect x="${cx}" y="${y}" width="${y < 10 ? 2 : 1}" height="1" fill="#4e3a26"/>`);
        }
    }
    write('bg-temple-roots', W, H, rects.join(''));
})();

// ---------------------------------------------------------------- Underwater backgrounds
// Light rays and bubbles
(() => {
    const W = 256, H = 60, r = rng(11);
    const rects = [];
    for (let i = 0; i < 6; i++) {
        const x0 = 10 + i * 44;
        for (let y = 0; y < H; y++) {
            rects.push(`<rect x="${x0 + Math.floor(y / 3)}" y="${y}" width="6" height="1" fill="#4fc3f7" fill-opacity="0.07"/>`);
        }
    }
    for (let i = 0; i < 30; i++) {
        const x = Math.floor(r() * W), y = Math.floor(r() * H);
        rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="#b3e5fc" fill-opacity="0.6"/>`);
    }
    write('bg-lake-light', W, H, rects.join(''));
})();

// Distant rocks
(() => {
    const W = 256, H = 48, r = rng(3);
    const rects = [];
    for (let i = 0; i < 7; i++) {
        const cx = Math.floor(i * 38 + r() * 10), h = 10 + Math.floor(r() * 22), w = 18 + Math.floor(r() * 16);
        for (let y = 0; y < h; y++) {
            const ww = Math.max(2, Math.floor(w * Math.sqrt(1 - (y / h) * (y / h))));
            rects.push(`<rect x="${cx - Math.floor(ww / 2)}" y="${H - y - 1}" width="${ww}" height="1" fill="#0b2a3d"/>`);
        }
    }
    write('bg-lake-rocks', W, H, rects.join(''));
})();

// Seaweed swaying up from the lake bed
(() => {
    const W = 256, H = 56, r = rng(17);
    const rects = [];
    for (let x = 2; x < W; x += 7 + Math.floor(r() * 9)) {
        const len = 10 + Math.floor(r() * 36);
        const c = r() < 0.5 ? '#1b5e20' : '#2e7d32';
        for (let y = 0; y < len; y++) {
            const sway = Math.round(Math.sin((y + x) / 4) * 1.2);
            rects.push(`<rect x="${x + sway}" y="${H - y - 1}" width="2" height="1" fill="${c}"/>`);
        }
        rects.push(`<rect x="${x + 2}" y="${H - Math.floor(len / 2)}" width="2" height="1" fill="#66bb6a"/>`);
    }
    write('bg-lake-weed', W, H, rects.join(''));
})();

// Water surface seen from below
(() => {
    const W = 256, H = 40;
    const rects = [];
    rects.push(`<rect x="0" y="0" width="${W}" height="3" fill="#81d4fa" fill-opacity="0.5"/>`);
    for (let x = 0; x < W; x += 2) {
        const y = 3 + Math.round(Math.sin(x / 6) * 1.5 + 1.5);
        rects.push(`<rect x="${x}" y="3" width="2" height="${y - 2}" fill="#4fc3f7" fill-opacity="0.35"/>`);
    }
    write('bg-lake-surface', W, H, rects.join(''));
})();

// Sandy lake bed
sheet('floor-sand', [[
    'YYYYYYYYYYYYYYYY',
    'yyyYyyyyyYyyyyyy',
    'SSSSsSSSSSSSsSSS',
    'SsSSSSSSsSSSSSSS',
    'SSSSSSsSSSSSSsSS',
    'SSsSSSSSSSsSSSSS',
    'SSSSSSSSSSSSSSsS',
    'sSSSSsSSSSSSSSSS',
    'SSSSSSSSsSSSSSSS'
]], { Y: '#e6c77a', y: '#c9a85a', S: '#a88a4a', s: '#8a6f37' });

console.log(`explorer frames: ${explorer.frames}`);
