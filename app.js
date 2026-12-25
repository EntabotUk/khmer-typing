// --- Keyboard Layout Management ---
let currentLayoutMode = "nida";
let activeLayoutData = null;
let KHMER_TO_QWERTY = {};

async function loadLayout(layoutName) {
    try {
        const response = await fetch(`./layout_${layoutName}.json`);
        const data = await response.json();
        activeLayoutData = data;

        KHMER_TO_QWERTY = {};
        for (const [key, val] of Object.entries(activeLayoutData)) {
            let codeStr = 'Key' + key.toUpperCase();
            if (key >= '0' && key <= '9') codeStr = 'Digit' + key;
            if (key === 'space') codeStr = 'Space';
            if (key === '-') codeStr = 'Minus';
            if (key === '=') codeStr = 'Equal';
            if (key === '[') codeStr = 'BracketLeft';
            if (key === ']') codeStr = 'BracketRight';
            if (key === '\\') codeStr = 'Backslash';
            if (key === ';') codeStr = 'Semicolon';
            if (key === '\'') codeStr = 'Quote';
            if (key === ',') codeStr = 'Comma';
            if (key === '.') codeStr = 'Period';
            if (key === '/') codeStr = 'Slash';

            if (val.normal) KHMER_TO_QWERTY[val.normal] = { qwerty: key, code: codeStr, shift: false, name: val.normal };
            if (val.shift) KHMER_TO_QWERTY[val.shift] = { qwerty: key, code: codeStr, shift: true, name: val.shift };
            if (val.altGr) KHMER_TO_QWERTY[val.altGr] = { qwerty: key, code: codeStr, shift: false, altGr: true, name: val.altGr };
        }

        // Add special combinations that output multiple codepoints (e.g. ាំ, េះ, ោះ)
        KHMER_TO_QWERTY['ាំ'] = { qwerty: 'A', code: 'KeyA', shift: true, name: 'ាំ (ស្រៈ ាំ)' };
        KHMER_TO_QWERTY['េះ'] = { qwerty: 'V', code: 'KeyV', shift: true, name: 'េះ (ស្រៈ េះ)' };
        KHMER_TO_QWERTY['ោះ'] = { qwerty: ':', code: 'Semicolon', shift: true, name: 'ោះ (ស្រៈ ោះ)' };

        if (window.gameInstance) {
            window.gameInstance.updateVirtualKeyboardLabels();
        }
    } catch (e) {
        console.error("Failed to load layout:", e);
    }
}


// --- Game Content Pool (Lessons & Sentences) ---
let GAME_LESSONS = {};

async function loadLessons() {
    const lessonFiles = [
        'consonants', 'vowels', 'vowels_words', 'independent_vowels', 
        'independent_vowels_words', 'subscripts', 'words', 'sentences', 'endless'
    ];
    for (const file of lessonFiles) {
        try {
            const res = await fetch(`lessons/${file}.json`);
            if (res.ok) {
                GAME_LESSONS[file] = await res.json();
            } else {
                console.error(`Failed to load lesson: ${file}`);
            }
        } catch (e) {
            console.error(`Error loading lesson ${file}:`, e);
        }
    }
}


// --- Synthesized Audio (Web Audio API) ---
// Volumes go from 0 (off) to 10, and the browser remembers them. Before the sliders there was only 'on' or 'off'.
function loadVolume(key) {
    let saved = null;
    try { saved = localStorage.getItem(key); } catch (e) { /* no storage: full */ }
    return saved === 'off' ? 0 : /^\d+$/.test(saved || '') ? Math.min(10, +saved) : 10;
}
function saveVolume(key, volume) {
    try { localStorage.setItem(key, volume); } catch (e) { /* until the page closes */ }
}
const loudness = (volume) => (volume / 10) ** 2; // the ear hears equal steps this way
/** sets one of the sliders on the pause screen */
function showVolume(id, volume) {
    const slider = document.getElementById(id);
    slider.value = volume;
    slider.style.setProperty('--fill', `${volume * 10}%`);
    slider.nextElementSibling.textContent = `${volume * 10}%`;
}

class AudioSynth {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.volume = 10;

        // Preload physical assets
        this.correctPopSound = new Audio('assets/sounds/correct_pop.mp3');
        this.vineBoomSound = new Audio('assets/sounds/vine_boom.mp3');
    }

    setVolume(volume) {
        this.volume = volume;
        this.enabled = volume > 0;
        this.correctPopSound.volume = this.vineBoomSound.volume = loudness(volume);
        if (this.master) this.master.gain.value = loudness(volume);
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.master = this.ctx.createGain(); // the volume of every made sound
            this.master.gain.value = loudness(this.volume);
            this.master.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    // One of the made sounds in sounds.js. The browser allows sound only after the first click or key, so until
    // then (a mouse moving over the menu) there is none, and nothing piles up to be heard later.
    sfx(name) {
        if (!this.enabled || !window.SOUND_EFFECTS || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
        this.init();
        const play = () => {
            if (!this.out) {
                this.out = this.ctx.createDynamicsCompressor(); // many at once stay clean
                this.out.connect(this.master);
            }
            window.SOUND_EFFECTS.play(name, this.ctx, this.out, this.ctx.currentTime + 0.005);
        };
        if (this.ctx.state === 'running') { play(); return; }
        const asked = performance.now();
        this.ctx.resume().then(() => { if (performance.now() - asked < 200) play(); }).catch(() => {});
    }

    playClick() {
        if (!this.enabled) return;
        this.correctPopSound.currentTime = 0;
        this.correctPopSound.play().catch(e => console.warn('Audio play failed:', e));
    }

    playError() {
        if (!this.enabled) return;
        this.vineBoomSound.currentTime = 0;
        this.vineBoomSound.play().catch(e => console.warn('Audio play failed:', e));
    }

    playSuccess() {
        if (!this.enabled) return;
        this.init();

        // Short double tone chime
        const playTone = (freq, time, duration) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.master);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, time);

            gain.gain.setValueAtTime(0.08, time);
            gain.gain.exponentialRampToValueAtTime(0.005, time + duration);

            osc.start(time);
            osc.stop(time + duration);
        };

        const now = this.ctx.currentTime;
        playTone(523.25, now, 0.1); // C5
        playTone(659.25, now + 0.08, 0.25); // E5
    }

    playDefeat() {
        if (!this.enabled) return;
        this.init();

        const now = this.ctx.currentTime;
        const playTone = (freq, start, duration) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.master);
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, start);
            gain.gain.setValueAtTime(0.1, start);
            gain.gain.linearRampToValueAtTime(0.001, start + duration);
            osc.start(start);
            osc.stop(start + duration);
        };

        playTone(220, now, 0.15); // A3
        playTone(207.65, now + 0.12, 0.15); // G#3
        playTone(196, now + 0.24, 0.3); // G3
    }
}

const synth = new AudioSynth();


// --- Game Engine Class ---
class TypingAdventureGame {
    constructor() {
        // Stats & Tracking
        this.score = 0;
        this.correctCharsTyped = 0;
        this.totalCharsTyped = 0;
        this.errorsCount = 0;
        this.startTime = null;
        this.timerInterval = null;
        this.successfulClears = 0;
        this.isLesson2InstructionActive = false;
        this.hasClearedLesson2Instruction = false;
        this.linearTargetIndex = 0;
        this.elapsedSeconds = 0;

        // Game state
        this.isPaused = false;

        // Lesson state
        this.currentLesson = 'consonants';
        this.currentText = "";
        this.textCodepoints = []; // Array of unicode codepoints to type
        this.typedIndex = 0; // Current index in textCodepoints

        // Level 1 dynamic obstacle state
        this.obstacleFrameId = null;
        this.obstacleType = ''; // 'sentinel', 'crate', 'gap'
        this.obstacleChar = '';
        this.obstacleX = 800;
        this.consonantProgress = 0;
        this.consonantTarget = 20;
        this.activeObstacles = [];
        this.crumblingElements = [];
        this.incorrectKeyPressCount = 0;

        // DOM elements
        this.successfulClears = 0;
        this.isLesson2InstructionActive = false;
        this.hasClearedLesson2Instruction = false;
        this.linearTargetIndex = 0;

        this.dom = {
            wpm: document.querySelector('#stat-wpm .stat-value'),
            accuracy: document.querySelector('#stat-accuracy .stat-value'),
            time: document.querySelector('#stat-time .stat-value'),
            score: document.querySelector('#stat-score .stat-value'),
            errors: document.querySelector('#stat-errors .stat-value'),
            progressBarText: document.querySelector('.progress-text'),
            progressBarFill: document.querySelector('.progress-bar-fill'),
            btnMenu: document.getElementById('btn-menu'),
            lessonName: document.getElementById('lesson-name'),
            layoutSelect: document.getElementById('layout-select'),
            explorer: document.getElementById('explorer'),
            monster: document.getElementById('monster'),
            monsterText: document.getElementById('monster-text'),
            typingText: document.getElementById('typing-text'),
            nextCharHint: document.getElementById('next-char-hint'),
            keyboard: document.getElementById('virtual-keyboard'),

            // Pause overlay elements
            pauseOverlay: document.getElementById('pause-overlay'),
            pauseToggleKeyboard: document.getElementById('pause-toggle-keyboard'),
            pauseVolumeSound: document.getElementById('pause-volume-sound'),
            pauseBtnResume: document.getElementById('pause-btn-resume'),
            pauseBtnRestart: document.getElementById('pause-btn-restart'),
            launchOverlay: document.getElementById('launch-menu-overlay'),
            launchLevelSelect: document.getElementById('launch-level-select'),
            launchBtnStart: document.getElementById('launch-btn-start'),
            levelCompleteOverlay: document.getElementById('level-complete-overlay'),
            completeScore: document.getElementById('complete-score'),
            completeWpm: document.getElementById('complete-wpm'),
            completeErrors: document.getElementById('complete-errors'),
            completeAccuracy: document.getElementById('complete-accuracy'),
            btnRestartLesson: document.getElementById('btn-restart-lesson'),
            btnNextLesson: document.getElementById('btn-next-lesson'),
            missionIntro: document.getElementById('mission-intro-overlay'),
            introToggleZwsp: document.getElementById('intro-toggle-zwsp'),
            pauseToggleZwsp: document.getElementById('pause-toggle-zwsp')
        };

        // Bind events
        this.dom.btnMenu.addEventListener('click', () => { this.dom.btnMenu.blur(); this.pauseGame(); }); // lessons are changed in the main menu only
        if (this.dom.layoutSelect) {
            this.dom.layoutSelect.addEventListener('change', async (e) => {
                currentLayoutMode = e.target.value;
                await loadLayout(currentLayoutMode);
                // The updateVirtualKeyboardLabels is called inside loadLayout
                // So no need to call it again, but if we need focus back, we can handle it
                this.dom.explorer.focus();
            });
        }

        // Bind pause overlay events
        this.dom.pauseToggleKeyboard.addEventListener('change', (e) => { this.setKeyboardVisibility(e.target.checked); synth.sfx(e.target.checked ? 'on' : 'off'); });
        [this.dom.introToggleZwsp, this.dom.pauseToggleZwsp].forEach(box => box.addEventListener('change', () => {
            this.setZwsp(box.checked);
            synth.sfx(box.checked ? 'on' : 'off');
            box.blur(); // the next key must reach the game
        }));
        this.loadZwspSetting();
        this.dom.pauseVolumeSound.addEventListener('input', (e) => { this.setSoundVolume(+e.target.value); synth.sfx('on'); });
        this.setSoundVolume(loadVolume('khmer-typing.sound'));
        document.querySelectorAll('.volume input').forEach(el => el.addEventListener('pointerup', () => setTimeout(() => el.blur())));
        this.dom.pauseBtnResume.addEventListener('click', () => { synth.sfx('resume'); this.resumeGame(); });
        this.dom.pauseBtnRestart.addEventListener('click', () => {
            this.restartGame();
            this.resumeGame();
        });

        // Give the keyboard back to the game after a menu or button is used
        document.querySelectorAll('select, button, input:not([type=range])').forEach(el => {
            el.addEventListener(el.tagName === 'BUTTON' ? 'click' : 'change', () => el.blur());
        });

        // Handle physical keyboard inputs
        window.addEventListener('keydown', (e) => this.handleKeyDown(e));
        window.addEventListener('keyup', (e) => this.handleKeyUp(e));

        // Setup Virtual Keyboard click events
        this.setupVirtualKeyboardClicks();

        // Dynamically update virtual keyboard labels to match KHMER_KEYMAP
        this.updateVirtualKeyboardLabels();

        // Parallax background speed control
        this.isRunnerActive = true;
    }

    init() {
        // Boot directly into paused launch menu state
        this.isPaused = true;
        this.pauseRunnerAnimations();
        this.dom.launchOverlay.classList.remove('hide');
        this.restartStats();
        this.loadNextText(); // set the first lesson up behind the menu, so its scene shows from the start

        // Start Game Button Handler
        this.dom.launchBtnStart.addEventListener('click', () => {
            this.dom.launchOverlay.classList.add('hide');
            const selectedLesson = this.dom.launchLevelSelect.value;

            this.changeLesson(selectedLesson);

            this.isPaused = false;
            this.resumeGame();
        });

        // Level Complete Buttons
        this.dom.btnRestartLesson.addEventListener('click', () => {
            this.dom.levelCompleteOverlay.classList.add('hide');
            this.restartGame();
            this.resumeGame();
        });

        this.dom.btnNextLesson.addEventListener('click', () => {
            this.dom.levelCompleteOverlay.classList.add('hide');
            const select = this.dom.launchLevelSelect;
            if (select.selectedIndex < select.options.length - 1) {
                select.selectedIndex++;
            } else {
                select.selectedIndex = 0; // Wrap around to start if it's the last lesson
            }
            const nextLesson = select.value;
            synth.sfx('enter');
            this.changeLesson(nextLesson);
            this.resumeGame();
        });
    }

    updateVirtualKeyboardLabels(isAltGrActive = false) {
        if (!activeLayoutData) return;
        for (const [key, mapInfo] of Object.entries(activeLayoutData)) {
            if (key === 'space') continue;
            let codeStr = 'Key' + key.toUpperCase();
            if (key >= '0' && key <= '9') codeStr = 'Digit' + key;
            if (key === '-') codeStr = 'Minus';
            if (key === '=') codeStr = 'Equal';
            if (key === '[') codeStr = 'BracketLeft';
            if (key === ']') codeStr = 'BracketRight';
            if (key === '\\') codeStr = 'Backslash';
            if (key === ';') codeStr = 'Semicolon';
            if (key === '\'') codeStr = 'Quote';
            if (key === ',') codeStr = 'Comma';
            if (key === '.') codeStr = 'Period';
            if (key === '/') codeStr = 'Slash';

            const keyEl = document.getElementById(codeStr);
            if (keyEl) {
                const normalEl = keyEl.querySelector('.key-bottom-right.purple');
                const shiftEl = keyEl.querySelector('.key-top-right.purple');
                const altGrEl = keyEl.querySelector('.key-top-left');
                const englishEl = keyEl.querySelector('.key-bottom-left');

                if (isAltGrActive) {
                    if (normalEl) normalEl.innerText = "";
                    if (shiftEl) shiftEl.innerText = "";
                    if (englishEl) englishEl.innerText = "";
                    if (altGrEl) {
                        if (mapInfo.altGr) {
                            altGrEl.innerText = mapInfo.altGr;
                            altGrEl.classList.add('purple');
                            // Scale and center the active AltGr symbol
                            altGrEl.style.fontSize = '1.75rem';
                            altGrEl.style.top = '50%';
                            altGrEl.style.left = '50%';
                            altGrEl.style.transform = 'translate(-50%, -50%)';
                            altGrEl.style.color = '#00e5ff';
                        } else {
                            altGrEl.innerText = "";
                        }
                    }
                } else {
                    if (normalEl) normalEl.innerText = mapInfo.normal || "";
                    if (shiftEl) shiftEl.innerText = mapInfo.shift || "";
                    // Restore English key logic
                    if (englishEl) {
                        if (key >= '0' && key <= '9') englishEl.innerText = key;
                        else if (key === '-') englishEl.innerText = "-";
                        else if (key === '=') englishEl.innerText = "=";
                        else if (key === '[') englishEl.innerText = "[";
                        else if (key === ']') englishEl.innerText = "]";
                        else if (key === '\\') englishEl.innerText = "\\";
                        else if (key === ';') englishEl.innerText = ";";
                        else if (key === '\'') englishEl.innerText = "'";
                        else if (key === ',') englishEl.innerText = ",";
                        else if (key === '.') englishEl.innerText = ".";
                        else if (key === '/') englishEl.innerText = "/";
                        else englishEl.innerText = key.toUpperCase();
                    }
                    if (altGrEl) {
                        // Reset centering and font scaling
                        altGrEl.style.fontSize = '';
                        altGrEl.style.top = '';
                        altGrEl.style.left = '';
                        altGrEl.style.transform = '';
                        altGrEl.style.color = '';
                        if (mapInfo.altGr) {
                            altGrEl.innerText = mapInfo.altGr;
                            altGrEl.classList.add('purple');
                        } else {
                            altGrEl.innerText = "";
                        }
                    }
                }
            }
        }
    }

    // Every time a level is entered, the walk begins at a random spot of its background.
    // data-walk tells the pixel stage to jump there instead of scrolling to it.
    placeWorldAtRandom() {
        this.worldX = Math.floor(Math.random() * 100000);
        const stage = this.dom.explorer.parentElement;
        stage.style.setProperty('--world-x', `${this.worldX}px`);
        stage.dataset.walk = (Number(stage.dataset.walk) || 0) + 1;
    }

    restartStats() {
        this.placeWorldAtRandom();
        this.endlessScene = -1; // Endless starts in the jungle again
        this.score = 0;
        this.correctCharsTyped = 0;
        this.totalCharsTyped = 0;
        this.errorsCount = 0;
        this.incorrectKeyPressCount = 0;
        this.elapsedSeconds = 0;
        this.startTime = null;
        this.successfulClears = 0;
        this.isLesson2InstructionActive = false;
        this.hasClearedLesson2Instruction = false;
        this.phrasesCleared = 0;
        this.linearTargetIndex = 0;
        this.wordHasMistake = false;

        // Cancel a pending Lesson 2 tutorial transition so it can't load text into another run
        if (this.lesson2TransitionTimer) {
            clearTimeout(this.lesson2TransitionTimer);
            this.lesson2TransitionTimer = null;
        }

        if (this.dom.progressBarFill) {
            this.dom.progressBarFill.style.width = '0%';
            this.dom.progressBarText.innerText = '0%';
        }

        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }

        this.updateStatsDisplay();
    }

    restartGame(quiet = false) {
        this.isPaused = false;
        this.dom.pauseOverlay.classList.add('hide');
        this.restartStats();

        // Reset explorer progression and camera
        const explorerEl = this.dom.explorer;
        if (explorerEl) {
            explorerEl.style.transform = 'translateX(0px)';
            explorerEl.parentElement.style.transform = 'translateX(0px)';
            explorerEl.classList.remove('stumble', 'flash-red');
        }

        // Clear active static obstacles from DOM
        if (this.activeObstacles) {
            this.activeObstacles.forEach(o => {
                if (o.el && o.el.parentNode) o.el.parentNode.removeChild(o.el);
            });
            this.activeObstacles = [];
        }

        // Reset original monster styling
        const monsterEl = this.dom.monster;
        if (monsterEl) {
            monsterEl.style.display = '';
            monsterEl.style.left = '';
            monsterEl.style.right = '';
            monsterEl.className = 'monster';
        }

        this.consonantProgress = 0;
        this.consonantTarget = 20;

        this.loadNextText();
        this.dom.explorer.className = 'explorer'; // Reset animations
        this.resumeRunnerAnimations();
        if (!quiet) synth.playSuccess();
    }

    changeLesson(lessonKey) {
        this.currentLesson = lessonKey;
        this.dom.launchLevelSelect.value = lessonKey; // "Next Lesson" is worked out from this one
        this.dom.lessonName.innerText = this.dom.launchLevelSelect.selectedOptions[0].text.replace(' / ', ' · ');
        if (window.gameMusic) gameMusic.update(); // the lesson may have its own track
        this.restartGame(true); // the menu and the Next button have their own sounds
        this.hideMissionIntro();
        if (lessonKey === 'sentences') this.showMissionIntro();
    }

    // Zero-width spaces can be switched off: then the words of a phrase follow each other with nothing to type
    // between them. The switch is on the card, in the pause menu and in the settings; the browser remembers it.
    loadZwspSetting() {
        let on = true;
        try { on = localStorage.getItem('khmer-typing.zwsp') !== 'off'; } catch (e) { /* no storage: on */ }
        this.setZwsp(on);
    }

    setZwsp(on) {
        const changed = this.zwspOn !== undefined && this.zwspOn !== on;
        this.zwspOn = on;
        this.dom.introToggleZwsp.checked = on;
        this.dom.pauseToggleZwsp.checked = on;
        this.dom.missionIntro.classList.toggle('zwsp-off', !on);
        if (!changed) return;
        try { localStorage.setItem('khmer-typing.zwsp', on ? 'on' : 'off'); } catch (e) { /* until the page closes */ }
        // the text on show starts over in its new form
        if (['sentences', 'endless'].includes(this.currentLesson)) this.loadNextText(true);
    }

    // Lesson 6 opens with a card on the two kinds of space. Keys are ignored for
    // 3 seconds, then "press any key to continue" appears and any key starts the lesson.
    showMissionIntro() {
        const overlay = this.dom.missionIntro;
        if (!overlay) return;
        this.introActive = true;
        overlay.classList.remove('ready', 'counting');
        const numbers = overlay.querySelectorAll('.intro-wait b');
        numbers.forEach((n) => { n.textContent = 3; });
        // The card is laid out and painted unseen while the new scene draws its first, heavy frames. It fades in
        // once the picture has run smoothly for 6 frames (or after 1.2 seconds on a slow computer).
        overlay.classList.add('waiting');
        overlay.classList.remove('hide');
        const run = this.introRun = (this.introRun || 0) + 1, began = performance.now();
        let calm = 0, last = began;
        const show = () => {
            if (!this.introActive || run !== this.introRun) return;
            const now = performance.now();
            calm = now - last < 25 ? calm + 1 : 0;
            last = now;
            if (calm < 6 && now - began < 1200) { requestAnimationFrame(show); return; }
            overlay.classList.remove('waiting');
            clearTimeout(this.introTimer);
            const curtain = document.getElementById('menu-curtain');
            let end = 0;
            const begin = () => {   // not while the lesson's name still covers the card
                if (curtain && curtain.classList.contains('on')) { this.introTimer = setTimeout(begin, 30); return; }
                overlay.classList.add('counting');
                end = performance.now() + 3000;
                count();
            };
            const count = () => {   // 3, 2, 1, then any key continues
                const left = end - performance.now(), secs = Math.ceil(left / 1000);
                if (secs <= 0) { overlay.classList.remove('counting'); overlay.classList.add('ready'); synth.sfx('go'); return; }
                numbers.forEach((n) => { n.textContent = secs; });
                synth.sfx('count');
                this.introTimer = setTimeout(count, left - (secs - 1) * 1000 + 5);
            };
            begin();
        };
        requestAnimationFrame(show);
    }

    hideMissionIntro() {
        clearTimeout(this.introTimer);
        this.introActive = false;
        if (this.dom.missionIntro) {
            this.dom.missionIntro.classList.add('hide');
            this.dom.missionIntro.classList.remove('ready', 'waiting', 'counting');
        }
    }

    setSoundVolume(volume) {
        synth.setVolume(volume);
        saveVolume('khmer-typing.sound', volume);
        showVolume('pause-volume-sound', volume);
    }

    setKeyboardVisibility(visible) {
        if (visible) {
            this.dom.keyboard.classList.remove('hide');
            this.dom.pauseToggleKeyboard.checked = true;
        } else {
            this.dom.keyboard.classList.add('hide');
            this.dom.pauseToggleKeyboard.checked = false;
        }
    }

    pauseGame() {
        if (this.isPaused) return;
        this.isPaused = true;
        synth.sfx('pause');

        // Stop timer
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }

        // Pause running animations
        this.pauseRunnerAnimations();

        // Pause obstacle loop if consonants level
        if (this.currentLesson === 'consonants') {
            if (this.obstacleFrameId) {
                cancelAnimationFrame(this.obstacleFrameId);
                this.obstacleFrameId = null;
            }
        }

        // Show pause overlay
        this.dom.pauseOverlay.classList.remove('hide');
    }

    resumeGame() {
        if (!this.isPaused) return;
        this.isPaused = false;

        // Resume timer if game was already started
        if (this.startTime) {
            this.startTime = Date.now() - (this.elapsedSeconds * 1000);
            this.timerInterval = setInterval(() => {
                this.elapsedSeconds++;
                this.updateStatsDisplay();
            }, 1000);
        }

        // Resume running animations
        this.resumeRunnerAnimations();

        // Resume obstacle loop if consonants, vowels or independent vowels level
        if (['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson)) {
            if (this.obstacleFrameId) cancelAnimationFrame(this.obstacleFrameId);
            this.obstacleFrameId = requestAnimationFrame(() => this.obstacleUpdateLoop());
        }

        // Hide pause overlay
        this.dom.pauseOverlay.classList.add('hide');
    }

    togglePause() {
        if (this.isPaused) {
            synth.sfx('resume');
            this.resumeGame();
        } else {
            this.pauseGame();
        }
    }

    // Load next text block based on selected lesson
    // again: the same text once more (the zero-width spaces were switched on or off)
    loadNextText(again = false) {
        let pool = GAME_LESSONS[this.currentLesson];
        let text = "";

        const isIsolatedTargetMode = ['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson);
        let parsed = [];

        if (this.currentLesson === 'endless') {
            // Endless mode compiles 4 random words separated by ZWSP
            const words = again ? this.endlessWords : [];
            while (words.length < 4) {
                const word = pool[Math.floor(Math.random() * pool.length)];
                if (!words.includes(word)) words.push(word);
            }
            this.endlessWords = words;
            // Join words using Zero Width Space (ZWSP); without it, single words stand apart with normal spaces
            text = words.join(this.zwspOn ? '\u200B' : ' ');
        } else if (isIsolatedTargetMode) {
            if (this.currentLesson === 'consonants') {
                if (this.successfulClears >= 33) {
                    for (let i = 0; i < 33; i++) parsed.push(pool[Math.floor(Math.random() * pool.length)]);
                } else {
                    const activePhasePool = pool;
                    for (let i = 0; i < activePhasePool.length; i++) {
                        let currentTarget = activePhasePool[this.linearTargetIndex];
                        parsed.push(currentTarget);
                        this.linearTargetIndex++;
                        if (this.linearTargetIndex >= activePhasePool.length) this.linearTargetIndex = 0;
                    }
                }
            } else if (this.currentLesson === 'vowels') {
                if (this.successfulClears >= 23) {
                    if (!this.isLesson2InstructionActive && !this.hasClearedLesson2Instruction) {
                        // All vowels done: show the tutorial and have the player type one full word
                        this.isLesson2InstructionActive = true;
                        parsed.push('សាលា');
                    } else if (!this.hasClearedLesson2Instruction) {
                        // Tutorial word typed: slide the slab away, then start word practice
                        this.isLesson2InstructionActive = false;
                        this.hasClearedLesson2Instruction = true;
                        
                        const slabContainer = this.dom.typingText.parentElement;
                        if (slabContainer) {
                            slabContainer.classList.replace('active', 'hidden');
                        }
                        
                        this.lesson2TransitionTimer = setTimeout(() => {
                            this.lesson2TransitionTimer = null;
                            this.loadNextText();
                        }, 500);
                        this.clearKeyHighlights();
                        this.updateStatsDisplay();
                        return;
                    } else {
                        pool = GAME_LESSONS['vowels_words'];
                        for (let i = 0; i < 15; i++) parsed.push(pool[Math.floor(Math.random() * pool.length)]);
                    }
                } else {
                    const activePhasePool = pool;
                    for (let i = 0; i < activePhasePool.length; i++) {
                        let currentTarget = activePhasePool[this.linearTargetIndex];
                        parsed.push(currentTarget);
                        this.linearTargetIndex++;
                        if (this.linearTargetIndex >= activePhasePool.length) this.linearTargetIndex = 0;
                    }
                }
            } else if (this.currentLesson === 'independent_vowels') {
                if (this.successfulClears >= 6) {
                    pool = GAME_LESSONS['independent_vowels_words'];
                    for (let i = 0; i < 15; i++) parsed.push(pool[Math.floor(Math.random() * pool.length)]);
                } else {
                    const activePhasePool = pool;
                    for (let i = 0; i < activePhasePool.length; i++) {
                        let currentTarget = activePhasePool[this.linearTargetIndex];
                        parsed.push(currentTarget);
                        this.linearTargetIndex++;
                        if (this.linearTargetIndex >= activePhasePool.length) this.linearTargetIndex = 0;
                    }
                }
            } else if (this.currentLesson === 'subscripts') {
                const activePhasePool = pool;
                for (let i = 0; i < activePhasePool.length; i++) {
                    let currentTarget = activePhasePool[this.linearTargetIndex];
                    parsed.push(currentTarget);
                    this.linearTargetIndex++;
                    if (this.linearTargetIndex >= activePhasePool.length) this.linearTargetIndex = 0;
                }
            }
            text = parsed.join('');
        } else {
            // The lists of Lessons 5 and 6 run from easy to hard. Each is cut into as many steps as a run has
            // texts, and every step gives one of its own, so a run gets harder and never repeats itself:
            // a row of 10 different words with normal spaces (Lesson 5), or a paragraph (Lesson 6).
            const steps = this.getTargetPhrases(), size = pool.length / steps, step = Math.min(this.phrasesCleared, steps - 1);
            const group = pool.slice(Math.floor(step * size), Math.floor((step + 1) * size));
            if (this.currentLesson === 'words') {
                for (let i = 0; i < 10; i++) {
                    const j = i + Math.floor(Math.random() * (group.length - i));
                    [group[i], group[j]] = [group[j], group[i]];
                }
                text = group.slice(0, 10).join(' ');
            } else {
                text = again ? this.currentText : group[Math.floor(Math.random() * group.length)];
            }
        }

        this.currentText = text;
        this.typedIndex = 0;

        // Clear active static obstacles from DOM to prevent state leakage
        if (this.activeObstacles) {
            this.activeObstacles.forEach(o => {
                if (o.el && o.el.parentNode) o.el.parentNode.removeChild(o.el);
            });
            this.activeObstacles = [];
        }

        if (!isIsolatedTargetMode) {
            // Parse text into codepoints, ensuring complex vowels remain single elements
            const compounds = ['ាំ', 'ុំ', 'ោះ', 'ុះ', 'េះ'];
            let tempArr = Array.from(text);
            for (let i = 0; i < tempArr.length; i++) {
                if (i < tempArr.length - 1) {
                    const combined = tempArr[i] + tempArr[i + 1];
                    if (compounds.includes(combined)) {
                        parsed.push(combined);
                        i++;
                        continue;
                    }
                }
                parsed.push(tempArr[i]);
            }
        }
        // With zero-width spaces switched off they are taken out, but where each word starts is kept
        this.wordBreaks = new Set();
        if (!this.zwspOn && this.isWordLesson()) {
            const kept = [];
            for (const c of parsed) {
                if (c === '\u200B') this.wordBreaks.add(kept.length); else kept.push(c);
            }
            parsed = kept;
        }
        this.textCodepoints = parsed;

        // The single labelled golem is no longer used: letter lessons spawn their own
        // targets, and word lessons line up one enemy per word under the text strip
        this.dom.monster.style.display = 'none';
        this.typoAtIndex = -1;

        this.applySceneTheme();
        this.renderPromptSlab();
        this.spawnStaticObstacles();
        this.spawnWordEnemies();
        this.updateNextCharacterHint();
        this.updateStatsDisplay();
    }

    isWordLesson() {
        return ['words', 'sentences', 'endless'].includes(this.currentLesson);
    }

    // Separators between words in the text to type
    isWordSeparator(c) {
        return c === undefined || /^[\u200B\s।॥។៕៖?!,()]$/.test(c);
    }

    // Lessons have their own scenes: Basic Consonants walks through deep jungle past
    // overgrown temples, Dependent and Independent Vowels walk through a village with the temple in the
    // distance, Common Words is in temple ruins, Paragraphs on the temple roof at sunrise ('lake' brings back its underwater scene), and Endless visits all of them, changing scene
    // with every new line of words. A theme with no pixel scene yet uses the CSS jungle.
    applySceneTheme() {
        let theme = 'jungle';
        if (this.currentLesson === 'consonants') theme = 'forest';
        else if (['vowels', 'independent_vowels'].includes(this.currentLesson)) theme = 'village';
        else if (this.currentLesson === 'subscripts') theme = 'causeway';
        else if (this.currentLesson === 'words') theme = 'temple';
        else if (this.currentLesson === 'sentences') theme = 'roof';
        else if (this.currentLesson === 'endless') {
            const cycle = ['forest', 'temple', 'village', 'roof', 'causeway'];
            this.endlessScene = ((this.endlessScene ?? -1) + 1) % cycle.length;
            theme = cycle[this.endlessScene];
        }
        const stage = this.dom.explorer.parentElement;
        stage.classList.remove('theme-jungle', 'theme-forest', 'theme-village', 'theme-causeway', 'theme-temple', 'theme-roof', 'theme-lake');
        stage.classList.add('theme-' + theme);
        this.sceneTheme = theme;
    }

    // Who lives in each scene, by how the explorer beats them: stomped on, smashed, or jumped over.
    // Drawn by scene/mobs.js. Returns a function that deals them out in turn, starting at a random one,
    // so the same row never comes twice and neighbours always differ.
    mobPicker() {
        const cast = {
            forest: { stomp: ['boar', 'frog', 'snapper', 'monkey'], smash: ['beetle', 'stump'], jump: ['briar'] },
            village: { stomp: ['rooster', 'crab', 'scarecrow', 'calf'], smash: ['jar', 'palmfruit'], jump: ['stakes'] },
            causeway: { stomp: ['golem', 'lion', 'wisp'], smash: ['naga', 'block'], jump: ['croc'] },
            temple: { stomp: ['bat', 'cobra', 'mask', 'spider'], smash: ['ghosturn', 'block'], jump: ['cobra'] },
            roof: { stomp: ['hornbill', 'gecko', 'cloud', 'kite'], smash: ['garuda', 'lotusbud'], jump: ['gecko'] }
        }[this.sceneTheme];
        const next = {};
        return (hit) => {
            if (!cast) return 'golem';
            const group = cast[hit];
            next[hit] = (next[hit] ?? Math.floor(Math.random() * group.length)) + 1;
            return group[next[hit] % group.length];
        };
    }

    // Word lessons: one enemy per word waits in a row ahead of the explorer.
    // The front one is defeated each time a whole word is typed.
    spawnWordEnemies() {
        (this.wordEnemies || []).forEach(o => o.el.remove());
        this.wordEnemies = [];
        if (!this.isWordLesson()) return;

        let words = 0;
        for (let i = 0; i < this.textCodepoints.length; i++) {
            if (!this.isWordSeparator(this.textCodepoints[i]) && (this.isWordSeparator(this.textCodepoints[i - 1]) || this.wordBreaks.has(i))) words++;
        }

        const pick = this.mobPicker();
        const stage = this.dom.explorer.parentElement;
        for (let i = 0; i < words; i++) {
            const el = document.createElement('div');
            const hit = i % 3 === 2 ? 'smash' : 'stomp';
            // the class only picks the plain picture used without the pixel stage
            el.className = 'monster word-enemy ' + (this.sceneTheme === 'lake' ? ['fish', 'jelly', 'crab'][i % 3] : hit === 'smash' ? 'cyber-crate' : 'robot-sentinel');
            el.dataset.hit = hit;
            el.dataset.mob = pick(hit);
            el.style.right = 'auto';
            const x = 230 + i * 110;
            el.style.left = `${x}px`;
            if (x > stage.offsetWidth - 152) el.style.opacity = '0'; // waits off to the right
            stage.appendChild(el);
            this.wordEnemies.push({ el, x, hit });
        }
        this.updateWordEnemyVisibility();
    }

    updateWordEnemyVisibility() {
        const rightLimit = this.dom.explorer.parentElement.offsetWidth - 80 - 72;
        this.wordEnemies.forEach(o => { o.el.style.opacity = o.x <= rightLimit ? '' : '0'; });
    }

    // Called after each correct key in a word lesson
    advanceWordEnemies() {
        const justTyped = this.textCodepoints[this.typedIndex - 1];
        const wordDone = !this.isWordSeparator(justTyped) && (this.isWordSeparator(this.textCodepoints[this.typedIndex]) || this.wordBreaks.has(this.typedIndex));
        if (!wordDone || !this.wordEnemies.length) return false;

        const front = this.wordEnemies.shift();
        front.el.classList.add('crumble');
        setTimeout(() => front.el.remove(), 500);
        this.triggerExplorerAction(front.hit);
        synth.sfx(front.hit);
        this.spawnCoin(front.x);

        const step = 110;
        this.wordEnemies.forEach(o => {
            o.x -= step;
            o.el.style.transition = 'left 0.4s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.3s ease';
            o.el.style.left = `${o.x}px`;
        });
        this.updateWordEnemyVisibility();
        this.advanceWorld(step);
        return true;
    }

    spawnStaticObstacles() {
        if (this.activeObstacles) {
            this.activeObstacles.forEach(o => {
                if (o.el && o.el.parentNode) o.el.parentNode.removeChild(o.el);
            });
        }
        this.activeObstacles = [];

        const startX = 260; // First target waits just in front of the explorer
        const minGap = 150; // Distance between targets when their labels are short
        const labelPadding = 24; // Space kept between two neighbouring labels

        let xPos = startX;
        let prevLabelWidth = 0;
        const pick = this.mobPicker();
        for (let i = 0; i < this.textCodepoints.length; i++) {
            const char = this.textCodepoints[i];

            // Dynamic obstacle type assignment based on character type
            const jumpChars = ['័', '៍', '៏', '៌', '៖', 'ៈ', 'ៗ', '(', ')', '៕', 'រួ', 'ួ', '!'];
            let type = '';
            let className = '';

            if (jumpChars.includes(char)) {
                type = 'gap';
                className = 'floor-gap';
            } else {
                type = (i % 2 === 0) ? 'sentinel' : 'crate';
                className = type === 'sentinel' ? 'robot-sentinel' : 'cyber-crate';
            }

            const el = document.createElement('div');
            el.className = `monster ${className}`;
            el.dataset.hit = { gap: 'jump', sentinel: 'stomp', crate: 'smash' }[type];
            el.dataset.mob = pick(el.dataset.hit);
            el.style.position = 'absolute';
            el.style.bottom = '30px';
            el.style.left = `${xPos}px`;
            el.style.right = 'auto';
            el.style.transition = 'none';
            el.style.zIndex = '1';

            const label = document.createElement('div');
            label.className = 'monster-label';
            label.innerText = char;
            label.style.fontSize = '2rem';
            label.style.fontWeight = 'bold';
            el.appendChild(label);

            if (['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson)) {
                this.dom.explorer.parentElement.appendChild(el);

                // Space targets by their label widths so long words never overlap
                const labelWidth = label.offsetWidth;
                if (i > 0) xPos += Math.max(minGap, (prevLabelWidth + labelWidth) / 2 + labelPadding);
                prevLabelWidth = labelWidth;
                el.style.left = `${xPos}px`;
            }

            let sequence = null;
            const normChar = char.normalize('NFC');
            
            let hasShortcut = false;
            if (activeLayoutData) {
                for (const val of Object.values(activeLayoutData)) {
                    if (val.normal === normChar || val.shift === normChar || val.altGr === normChar) {
                        hasShortcut = true;
                        break;
                    }
                }
            }

            if (!hasShortcut && Array.from(normChar).length > 1) {
                let seq = [];
                let tempArr = Array.from(normChar);
                for (let i = 0; i < tempArr.length; i++) {
                    // Check 3-character compounds (like 'ោះ' which is េ + ោ + ះ)
                    if (i < tempArr.length - 2) {
                        const combined3 = tempArr[i] + tempArr[i+1] + tempArr[i+2];
                        let has3 = false;
                        if (activeLayoutData) {
                            for (const val of Object.values(activeLayoutData)) {
                                if (val.normal === combined3 || val.shift === combined3 || val.altGr === combined3) {
                                    has3 = true; break;
                                }
                            }
                        }
                        if (has3) {
                            seq.push(combined3);
                            i += 2;
                            continue;
                        }
                    }
                    // Check 2-character compounds (like 'ាំ', 'ុំ', 'េះ', 'ុះ')
                    if (i < tempArr.length - 1) {
                        const combined2 = tempArr[i] + tempArr[i + 1];
                        let has2 = false;
                        if (activeLayoutData) {
                            for (const val of Object.values(activeLayoutData)) {
                                if (val.normal === combined2 || val.shift === combined2 || val.altGr === combined2) {
                                    has2 = true; break;
                                }
                            }
                        }
                        if (has2) {
                            seq.push(combined2);
                            i++;
                            continue;
                        }
                    }
                    seq.push(tempArr[i]);
                }
                sequence = seq.map(s => s.normalize('NFC'));
            }

            this.activeObstacles.push({
                type: type,
                char: char.normalize('NFC'),
                sequence: sequence,
                currentStrokeIndex: 0,
                x: xPos,
                width: el.offsetWidth,
                el: el
            });
        }

        this.updateObstacleVisibility();

        if (this.obstacleFrameId) cancelAnimationFrame(this.obstacleFrameId);
        this.obstacleFrameId = requestAnimationFrame(() => this.obstacleUpdateLoop());
    }

    // Lesson 4 and the words of Lessons 2 and 3 (not their single vowels) show their progress letter by letter
    hasWordProgress(obstacle) {
        return ['vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson) && !!obstacle && !!obstacle.sequence
            && /[\u1780-\u17B3]/.test(obstacle.char);
    }

    // The letters and vowels already typed change colour on the word's sign
    showWordProgress(obstacle) {
        if (!this.hasWordProgress(obstacle)) return;
        const label = obstacle.el.querySelector('.monster-label');
        if (label) WordProgress.paint(label, obstacle.sequence, obstacle.currentStrokeIndex);
        // Lesson 2's tutorial shows its word a second time, in the box above the keyboard
        const shown = this.isLesson2InstructionActive && this.dom.typingText.querySelector('.char-current');
        if (shown) {
            shown.style.display = 'inline-block';
            WordProgress.paint(shown, obstacle.sequence, obstacle.currentStrokeIndex);
        }
    }

    // The end (exclusive) of the word that starts at an index of the text; the index itself if it is a separator
    wordEnd(from) {
        let end = from;
        while (end < this.textCodepoints.length && !this.isWordSeparator(this.textCodepoints[end]) && !(end > from && this.wordBreaks.has(end))) end++;
        return end;
    }

    // Lessons 5 to 7: the same letter by letter colours, on the current word of the strip above the scene
    showStripProgress() {
        const keysOf = (el) => {
            const from = +el.dataset.from, keys = [];
            let done = 0;
            for (let i = from; i < this.wordEnd(from); i++) {
                const o = this.activeObstacles && this.activeObstacles[i], char = this.textCodepoints[i];
                const seq = o && o.sequence && o.char === char ? o.sequence : [char];
                keys.push(...seq);
                if (i < this.typedIndex) done += seq.length;
                else if (i === this.typedIndex && seq.length > 1) done += o.currentStrokeIndex || 0;
            }
            return { keys, done };
        };
        const text = this.dom.typingText, current = text.querySelector('.word-current');
        if (current) {
            const { keys, done } = keysOf(current);
            if (done) WordProgress.paint(current, keys, done);
        }
        // the words that come next are worked out in quiet moments, so no key waits for them
        if (!current || +current.dataset.from === this.typedIndex) {
            const next = [current, text.querySelector('.strip-word.char-future')].filter(Boolean);
            setTimeout(() => next.forEach(el => { if (el.isConnected) WordProgress.prepare(el, keysOf(el).keys); }), 60);
        }
    }

    // Work out the next word's letters in a quiet moment, so the first key never waits for it
    prepareWordProgress(obstacle) {
        if (!this.hasWordProgress(obstacle)) return;
        setTimeout(() => {
            const label = obstacle.el.isConnected && obstacle.el.querySelector('.monster-label');
            if (label) WordProgress.prepare(label, obstacle.sequence);
        }, 60);
    }

    // Only show targets whose label fits fully before the right pillar; the rest fade
    // in as the explorer advances
    updateObstacleVisibility() {
        const stageWidth = this.dom.explorer.parentElement.offsetWidth;
        const rightLimit = stageWidth - 80; // inner edge of the right pillar
        this.activeObstacles.forEach(o => {
            const label = o.el.querySelector('.monster-label');
            const halfLabel = label ? label.offsetWidth / 2 : 0;
            const rightEdge = o.x + (o.width || 64) / 2 + halfLabel;
            o.el.style.opacity = rightEdge <= rightLimit ? '' : '0';
        });
    }

    obstacleUpdateLoop() {
        if (this.isPaused || !['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson) || this.isLesson2InstructionActive) {
            this.obstacleFrameId = null;
            return;
        }

        const speed = 0; // Targets wait for the player, like the 1992 Mario typing game

        // Move ONLY the active target
        if (this.activeObstacles.length > 0 && this.typedIndex < this.activeObstacles.length) {
            const target = this.activeObstacles[this.typedIndex];

            // Ensure no CSS transitions fight with frame-by-frame sliding
            target.el.style.transition = 'none';

            if (target.isBouncing) {
                target.x += 15.0; // move quickly back
                if (target.x >= 500) {
                    target.x = 500;
                    target.isBouncing = false;
                }
            } else if (target.isCharging) {
                target.x -= 15.0; // speed up towards player
                if (target.x <= 140) {
                    this.handleObstacleMiss(target);
                }
            } else {
                target.x -= speed;
                if (target.x <= 140) {
                    this.handleObstacleMiss(target);
                }
            }

            target.el.style.left = `${target.x}px`;
        }

        this.obstacleFrameId = requestAnimationFrame(() => this.obstacleUpdateLoop());
    }

    handleObstacleMiss(target) {
        if (!target.isCharging) {
            this.errorsCount++;
            this.incorrectKeyPressCount++;
            this.score = Math.max(0, this.score - 5);
            synth.playError();
        }
        this.triggerPlayerDamage();

        // Stop charge, trigger smooth bounce back
        target.isCharging = false;
        target.isBouncing = true;

        // Shake prompt slab
        this.dom.typingText.parentElement.classList.add('shake');
        setTimeout(() => {
            this.dom.typingText.parentElement.classList.remove('shake');
        }, 200);

        this.updateStatsDisplay();
    }

    showLevelCompleteScreen() {
        this.isPaused = true;
        this.pauseRunnerAnimations();
        clearInterval(this.timerInterval);

        synth.playSuccess();

        // Populate final stats
        this.dom.completeScore.innerText = this.score;
        this.dom.completeWpm.innerText = this.dom.wpm.innerText;
        this.dom.completeAccuracy.innerText = this.dom.accuracy.innerText;

        this.dom.levelCompleteOverlay.classList.remove('hide');
    }

    triggerPlayerDamage() {
        this.dom.explorer.classList.remove('jump', 'attack', 'smash', 'stumble', 'flash-red');
        void this.dom.explorer.offsetWidth;
        this.dom.explorer.classList.add('flash-red');
        setTimeout(() => {
            this.dom.explorer.classList.remove('flash-red');
        }, 500);
    }

    // Render text with highlighting (grapheme-segmented for visual clarity)
    renderPromptSlab() {
        // We want to highlight character-by-character based on typedIndex.
        // We will build the HTML string directly.
        let html = "";
        const words = this.isWordLesson();

        for (let i = 0; i < this.textCodepoints.length; i++) {
            // Word lessons: each word is one piece, so its letters join up as they should
            const end = words ? this.wordEnd(i) : i;
            if (end > i) {
                const state = end <= this.typedIndex ? 'char-correct' : i > this.typedIndex ? 'char-future'
                    : `word-current${this.typoAtIndex >= i && this.typoAtIndex === this.typedIndex ? ' word-error' : ''}`;
                html += `<span class="strip-word ${state}" data-from="${i}">${this.textCodepoints.slice(i, end).join('')}</span>`;
                i = end - 1;
                continue;
            }

            const char = this.textCodepoints[i];
            let classStr = "";

            if (i < this.typedIndex) {
                classStr = "char-correct";
            } else if (i === this.typedIndex) {
                classStr = i === this.typoAtIndex ? "char-current char-error" : "char-current";
            } else {
                classStr = "char-future";
            }

            // The invisible space (ZWSP) shows as a small dot, the ordinary one as the gap it is
            if (char === '\u200B') {
                html += `<span class="zwsp-dot ${classStr}">&nbsp;</span>`;
            } else if (char === ' ') {
                html += `<span class="space-gap ${classStr}">&nbsp;</span>`;
            } else {
                html += `<span class="${classStr}">${char}</span>`;
            }
        }

        this.dom.typingText.innerHTML = html;

        // Conditionally hide the slab for Lesson 1 & 2
        const slabContainer = this.dom.typingText.parentElement;

        // Word lessons: the text runs as one pixel-framed strip above the scene
        slabContainer.classList.toggle('scene-strip', words);
        
        // Remove existing tutorial text if any
        const existingTutorial = slabContainer.querySelector('.tutorial-text');
        if (existingTutorial) existingTutorial.remove();
        slabContainer.classList.remove('preview-tutorial-mode');

        if (this.isLesson2InstructionActive) {
            slabContainer.style.display = '';
            slabContainer.classList.add('preview-tutorial-mode', 'instruction-slide');
            
            // Only trigger slide-in animation if it doesn't already have 'active'
            if (!slabContainer.classList.contains('active')) {
                slabContainer.classList.add('hidden');
                // Force reflow
                void slabContainer.offsetWidth;
                slabContainer.classList.replace('hidden', 'active');
            }
            
            const tutorialDiv = document.createElement('div');
            tutorialDiv.className = 'tutorial-text';
            tutorialDiv.style.textAlign = 'center';
            tutorialDiv.style.color = '#ffd000';
            tutorialDiv.innerText = 'ដើម្បីវាយព្យញ្ជនៈ ផ្សំនឹងស្រៈ យើងត្រូវចងចាំដូចខាងក្រោម ៖ - វាយតាមលំដាប់ប្រកប ស + ា + ល + ា = សាលា';
            slabContainer.insertBefore(tutorialDiv, this.dom.typingText);
        } else if (['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson)) {
            slabContainer.style.display = 'none';
            slabContainer.classList.remove('instruction-slide', 'hidden', 'active');
        } else {
            slabContainer.style.display = '';
            slabContainer.classList.remove('instruction-slide', 'hidden', 'active');
        }

        if (words) this.showStripProgress();

        // After DOM update, slide the track to center the active target
        setTimeout(() => {
            const currentEl = this.dom.typingText.querySelector('.char-current, .word-current');
            const slabWidth = this.dom.typingText.parentElement.offsetWidth;

            if (this.isLesson2InstructionActive) {
                // The tutorial slab is centered by CSS, not by sliding the track
                this.dom.typingText.style.transform = 'none';
            } else if (currentEl) {
                // Calculate exact offset to place the center of the active char in the center of the slab
                const centerOffset = (slabWidth / 2) - currentEl.offsetLeft - (currentEl.offsetWidth / 2);
                this.dom.typingText.style.transform = `translateX(${centerOffset}px)`;
            } else if (this.typedIndex === 0) {
                this.dom.typingText.style.transform = `translateX(${slabWidth / 2 - 15}px)`;
            }
        }, 0);
    }

    // Show hints for key combinations
    setNextCharHint(html) {
        // The hint banner is optional: it is not in the current page layout
        if (this.dom.nextCharHint) this.dom.nextCharHint.innerHTML = html;
    }

    updateNextCharacterHint() {
        if (this.typedIndex >= this.textCodepoints.length) {
            this.setNextCharHint("អបអរសាទរ! / Completed! 🎉");
            this.clearKeyHighlights();
            return;
        }

        let char = this.textCodepoints[this.typedIndex];
        let mapping = null;

        if (this.activeObstacles && this.typedIndex < this.activeObstacles.length) {
            const activeObstacle = this.activeObstacles[this.typedIndex];
            char = activeObstacle.char;
            if (!activeObstacle.currentStrokeIndex) {
                this.prepareWordProgress(activeObstacle);
                this.prepareWordProgress(this.activeObstacles[this.typedIndex + 1]);
            }

            let hasShortcut = false;
            if (activeLayoutData) {
                for (const val of Object.values(activeLayoutData)) {
                    if (val.normal === char || val.shift === char || val.altGr === char) {
                        hasShortcut = true;
                        break;
                    }
                }
            }

            // If there's no single-key shortcut (like "កា"), use the sequence substroke
            if (!hasShortcut && activeObstacle.sequence && activeObstacle.currentStrokeIndex < activeObstacle.sequence.length) {
                char = activeObstacle.sequence[activeObstacle.currentStrokeIndex];
            }

            // Explicit reverse lookup through active layout data
            if (activeLayoutData) {
                for (const [key, val] of Object.entries(activeLayoutData)) {
                    if (val.normal === char) {
                        mapping = { qwerty: key, shift: false, name: val.normal }; break;
                    } else if (val.shift === char) {
                        mapping = { qwerty: key, shift: true, name: val.shift }; break;
                    } else if (val.altGr === char) {
                        mapping = { qwerty: key, shift: false, altGr: true, name: val.altGr }; break;
                    }
                }
            }

            if (mapping) {
                let key = mapping.qwerty;
                let codeStr = 'Key' + key.toUpperCase();
                if (key >= '0' && key <= '9') codeStr = 'Digit' + key;
                if (key === 'space') codeStr = 'Space';
                if (key === '-') codeStr = 'Minus';
                if (key === '=') codeStr = 'Equal';
                if (key === '[') codeStr = 'BracketLeft';
                if (key === ']') codeStr = 'BracketRight';
                if (key === '\\') codeStr = 'Backslash';
                if (key === ';') codeStr = 'Semicolon';
                if (key === '\'') codeStr = 'Quote';
                if (key === ',') codeStr = 'Comma';
                if (key === '.') codeStr = 'Period';
                if (key === '/') codeStr = 'Slash';
                mapping.code = codeStr;
            }
        }

        if (!mapping) {
            mapping = KHMER_TO_QWERTY[char];
        }

        this.clearKeyHighlights();

        if (mapping) {
            // Highlight virtual keyboard
            const keyEl = document.getElementById(mapping.code);
            if (keyEl) {
                keyEl.classList.add('highlight-next');
            }

            // Highlight shift key if needed
            if (mapping.shift) {
                document.getElementById('ShiftLeft').classList.add('highlight-shift');
                document.getElementById('ShiftRight').classList.add('highlight-shift');
            }

            // Highlight altGr key if needed
            if (mapping.altGr) {
                const altEl = document.getElementById('AltRight');
                const ctrlL = document.getElementById('ControlLeft');
                const altL = document.getElementById('AltLeft');
                if (altEl) altEl.classList.add('highlight-shift');
                if (ctrlL) ctrlL.classList.add('highlight-shift');
                if (altL) altL.classList.add('highlight-shift');
            }

            // Build human-readable instruction banner
            let keyCombo = mapping.shift ? `Shift + ${mapping.qwerty.toUpperCase()}` : mapping.qwerty.toUpperCase();
            if (mapping.altGr) {
                keyCombo = `AltGr + ${mapping.qwerty.toUpperCase()}`;
            }
            if (mapping.code === 'Space') {
                keyCombo = mapping.shift ? 'Shift + Space' : 'Space';
            }
            this.setNextCharHint(`<span style="color:#00e5ff">${char}</span> &nbsp;→&nbsp; <span style="color:#ffd000">${keyCombo}</span> (${mapping.name})`);
        } else {
            // Fallback for symbols or unmapped characters
            this.setNextCharHint(`<span style="color:#00e5ff">${char}</span> (ស្វែងរកនៅលើក្តារចុច / Type Character)`);
        }
    }

    clearKeyHighlights() {
        document.querySelectorAll('.key').forEach(key => {
            key.classList.remove('highlight-next', 'highlight-shift');
        });
        const altR = document.getElementById('AltRight');
        if (altR) altR.classList.remove('highlight-shift');
    }

    // Start timer on first keystroke
    startTimer() {
        this.startTime = Date.now();
        this.timerInterval = setInterval(() => {
            this.elapsedSeconds++;
            this.updateStatsDisplay();
        }, 1000);
    }

    // Phrases needed to finish a word/paragraph lesson (endless never finishes)
    getTargetPhrases() {
        if (this.currentLesson === 'endless') return null;
        return this.currentLesson === 'sentences' ? 3 : 5;
    }

    updateStatsDisplay() {
        // Calculate WPM: Net WPM = (typedCorrect / 5 - errors) / minutes
        const minutes = this.elapsedSeconds > 0 ? this.elapsedSeconds / 60 : 0.01;
        const errors = this.currentLesson === 'consonants' ? this.incorrectKeyPressCount : this.errorsCount;
        const wpmVal = Math.max(0, Math.round(((this.correctCharsTyped / 5) - errors) / minutes));
        this.dom.wpm.innerText = wpmVal;

        // Accuracy
        let accuracyVal = 100;
        if (this.currentLesson === 'consonants') {
            const totalAttempts = this.correctCharsTyped + this.incorrectKeyPressCount;
            accuracyVal = totalAttempts > 0 ? Math.round((this.correctCharsTyped / totalAttempts) * 100) : 100;
        } else {
            accuracyVal = this.totalCharsTyped > 0
                ? Math.round((this.correctCharsTyped / this.totalCharsTyped) * 100)
                : 100;
        }
        this.dom.accuracy.innerText = `${accuracyVal}%`;

        // Update Errors live counter
        if (this.dom.errors) {
            this.dom.errors.innerText = errors;
        }

        // Time format MM:SS
        const mm = String(Math.floor(this.elapsedSeconds / 60)).padStart(2, '0');
        const ss = String(this.elapsedSeconds % 60).padStart(2, '0');
        this.dom.time.innerText = `${mm}:${ss}`;

        // Score
        this.dom.score.innerText = this.score;

        // Progress Bar
        let progressPercent = 0;
        const isIsolatedTargetMode = ['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson);

        if (isIsolatedTargetMode) {
            let totalRequiredClears = 38;
            if (this.currentLesson === 'consonants') totalRequiredClears = 66;
            else if (this.currentLesson === 'independent_vowels') totalRequiredClears = 21;
            else if (this.currentLesson === 'subscripts') totalRequiredClears = 32;
            progressPercent = Math.min(100, Math.round((this.successfulClears / totalRequiredClears) * 100));
        } else {
            // Share of the whole lesson: finished phrases plus the part of the current one
            const total = this.textCodepoints.length;
            const phrasePart = total > 0 ? this.typedIndex / total : 0;
            const target = this.getTargetPhrases();
            progressPercent = target
                ? Math.min(100, Math.round(((this.phrasesCleared + (phrasePart < 1 ? phrasePart : 0)) / target) * 100))
                : Math.round(phrasePart * 100); // endless: progress through the current phrase
        }

        this.dom.progressBarText.innerText = `${progressPercent}%`;
        this.dom.progressBarFill.style.width = `${progressPercent}%`;
    }

    // Intercept physical key presses
    handleKeyDown(e) {
        if (e.repeat) return; // Prevent held-down key repeats
        // Ignore inputs to selectors
        if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') {
            if (e.key !== 'Escape') return;
            e.target.blur(); // Esc leaves the pause screen from a slider too
        }

        // Diagnostic Console Tracker
        const activeObstacle = this.activeObstacles ? this.activeObstacles[this.typedIndex] : null;
        console.log(`[Diagnostic] typedInput: ${e.key}, currentLayoutMode: ${currentLayoutMode}, textCodepoint: ${this.textCodepoints ? this.textCodepoints[this.typedIndex] : undefined}, sequence: ${activeObstacle ? JSON.stringify(activeObstacle.sequence) : 'None'}, currentIndex: ${activeObstacle ? activeObstacle.currentStrokeIndex : 'None'}`);


        const isAltGrActive = e.altKey; // AltGr on Windows, Option on Mac

        // Mission intro: any key continues once its 3 seconds are up
        if (this.introActive) {
            e.preventDefault();
            if (this.dom.missionIntro.classList.contains('ready') && !e.repeat) { synth.sfx('pick'); this.hideMissionIntro(); }
            return;
        }

        // Escape key toggles pause
        if (e.key === 'Escape') {
            // Nothing to pause on the start and results screens
            const menuOpen = [this.dom.launchOverlay, this.dom.levelCompleteOverlay].some(el => !el.classList.contains('hide'));
            if (!menuOpen) this.togglePause();
            e.preventDefault();
            return;
        }

        // Block typing if paused
        if (this.isPaused) return;

        // Standard modifiers, function keys
        if (['Meta', 'CapsLock', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'ContextMenu', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) return;

        // Shift modifier visual highlight
        if (e.key === 'Shift') {
            this.dom.keyboard.classList.add('shift-active');
            const shiftL = document.getElementById('ShiftLeft');
            const shiftR = document.getElementById('ShiftRight');
            if (shiftL) shiftL.classList.add('active');
            if (shiftR) shiftR.classList.add('active');
            return;
        }

        // Alt/AltGr/Ctrl modifier visual highlight
        if (e.key === 'Alt' || e.key === 'AltGraph' || e.key === 'Control') {
            if (isAltGrActive) {
                const altEl = document.getElementById('AltRight');
                if (altEl) altEl.classList.add('active');
                this.updateVirtualKeyboardLabels(true);
            }
            if (e.key !== 'Control') e.preventDefault();
            return;
        }


        // Prevent standard scroll keys, tab defaults in browser
        if (e.key === 'Tab' || e.key === ' ' || e.key === 'Backspace') {
            e.preventDefault();
        }

        // Browser shortcuts (Ctrl+C, Cmd+R...) and non-typing keys (Backspace, Tab, F5...) are not mistakes
        if ((e.ctrlKey || e.metaKey) && !isAltGrActive) return;
        if (isAltGrActive) e.preventDefault();
        if (!/^(Key[A-Z]|Digit\d|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Space)$/.test(e.code)) return;

        // Ignore keys pressed between two texts, when there is nothing to type
        if (!this.activeObstacles || this.typedIndex >= this.activeObstacles.length) return;

        // Play sounds and start timer
        if (!this.startTime) {
            this.startTimer();
        }

        // Match key code to virtual key and press it
        const keyEl = document.getElementById(e.code);
        if (keyEl) {
            keyEl.classList.add('active');
        }

        this.totalCharsTyped++;

        // Determine typed character based on QWERTY layout key mapping
        let typedChar = "";

        let physicalKey = "";
        if (e.code.startsWith('Key')) physicalKey = e.code.charAt(3).toLowerCase();
        else if (e.code.startsWith('Digit')) physicalKey = e.code.charAt(5);
        else if (e.code === 'Minus') physicalKey = '-';
        else if (e.code === 'Equal') physicalKey = '=';
        else if (e.code === 'BracketLeft') physicalKey = '[';
        else if (e.code === 'BracketRight') physicalKey = ']';
        else if (e.code === 'Backslash') physicalKey = '\\';
        else if (e.code === 'Semicolon') physicalKey = ';';
        else if (e.code === 'Quote') physicalKey = "'";
        else if (e.code === 'Comma') physicalKey = ',';
        else if (e.code === 'Period') physicalKey = '.';
        else if (e.code === 'Slash') physicalKey = '/';
        else if (e.code === 'Space') physicalKey = 'space';
        else physicalKey = e.key.toLowerCase();

        const mapInfo = activeLayoutData ? activeLayoutData[physicalKey] : null;
        if (mapInfo) {
            if (isAltGrActive && mapInfo.altGr) {
                typedChar = mapInfo.altGr;
            } else if (e.shiftKey && mapInfo.shift) {
                typedChar = mapInfo.shift;
            } else {
                typedChar = mapInfo.normal;
            }
        } else {
            // Try fallback translation
            typedChar = e.key;
        }

        // The Active Target Scope Fix: Validate we haven't passed the end of the obstacles
        if (!this.activeObstacles || this.typedIndex >= this.activeObstacles.length) return;

        // Validate character typed against current index
        const expectedChar = this.textCodepoints[this.typedIndex];

        // 1. Inject Binary/Hex Telemetry
        const activeObst = this.activeObstacles[this.typedIndex];
        console.log("Typed Hex:", escape(e.key));
        console.log("Target Hex:", escape(expectedChar));

        const normalizedTypedChar = typedChar ? typedChar.normalize('NFC') : '';
        // The space bar goes by the Khmer layout alone: Space is the zero-width space, Shift + Space the ordinary
        // one. An English keyboard reports ' ' for both, which must not let Space pass at a gap.
        const normalizedFallbackKey = e.code === 'Space' && mapInfo ? normalizedTypedChar : e.key.normalize('NFC');

        let isCorrect = false;
        let isSubStrokeMatch = false;
        let isSequenceMismatch = false;

        if (activeObst && activeObst.sequence) {
            const expectedSubChar = activeObst.sequence[activeObst.currentStrokeIndex];
            
            if (normalizedTypedChar === expectedChar || normalizedFallbackKey === expectedChar) {
                isCorrect = true;
                activeObst.currentStrokeIndex = activeObst.sequence.length;
            } else if (normalizedTypedChar === expectedSubChar || normalizedFallbackKey === expectedSubChar) {
                isSubStrokeMatch = true;
                activeObst.currentStrokeIndex++;

                if (activeObst.currentStrokeIndex >= activeObst.sequence.length) {
                    isCorrect = true;
                }
            } else {
                isSequenceMismatch = true;
            }
            if (isCorrect || isSubStrokeMatch) this.showWordProgress(activeObst);
            if (isSubStrokeMatch && !isCorrect && this.isWordLesson()) this.showStripProgress();
        } else {
            // NIDA comma explicit check for legacy bypass, just in case
            if (currentLayoutMode === 'nida' && e.key === ',' && expectedChar && (expectedChar.includes('\u17BB') || expectedChar.includes('\u17C6') || expectedChar === 'ុំ')) {
                isCorrect = true;
            } else if (normalizedTypedChar === expectedChar || normalizedFallbackKey === expectedChar) {
                isCorrect = true;
            }
        }

        // --- VISUAL FEEDBACK LOGIC ---
        if (typedChar && typedChar !== ' ' && typedChar !== '\u200B') {
            const feedbackBox = document.getElementById('stat-last-pressed');
            const feedbackChar = document.getElementById('last-pressed-char');
            if (feedbackBox && feedbackChar) {
                feedbackChar.innerText = typedChar;
                feedbackBox.style.borderColor = '#00e5ff';
                feedbackBox.style.color = '#00e5ff';
            }
        }

        if (isCorrect) {
            if (keyEl) {
                keyEl.classList.add('glow-correct');
                setTimeout(() => keyEl.classList.remove('glow-correct'), 300);
            }
            if (isAltGrActive) {
                const altEl = document.getElementById('AltRight');
                const ctrlL = document.getElementById('ControlLeft');
                const altL = document.getElementById('AltLeft');
                if (altEl) {
                    altEl.classList.add('glow-correct');
                    setTimeout(() => altEl.classList.remove('glow-correct'), 300);
                }
                if (ctrlL) {
                    ctrlL.classList.add('glow-correct');
                    setTimeout(() => ctrlL.classList.remove('glow-correct'), 300);
                }
                if (altL) {
                    altL.classList.add('glow-correct');
                    setTimeout(() => altL.classList.remove('glow-correct'), 300);
                }
            }
            this.processCorrectKeystroke();
        } else if (isSubStrokeMatch) {
            // Correct partial stroke: glow green but do not process full correct keystroke yet
            this.correctCharsTyped++;
            this.updateStatsDisplay();
            synth.playClick();

            if (keyEl) {
                keyEl.classList.add('glow-correct');
                setTimeout(() => keyEl.classList.remove('glow-correct'), 300);
            }
            this.updateNextCharacterHint();
        } else if (isSequenceMismatch) {
            // Mismatch (The Fix): Immediately trigger the error counter and log penalty without secondary checks
            this.wordHasMistake = true;
            this.errorsCount++;
            this.incorrectKeyPressCount++;
            this.score = Math.max(0, this.score - 5);
            this.updateStatsDisplay();

            if (keyEl) {
                keyEl.classList.add('glow-incorrect');
                setTimeout(() => keyEl.classList.remove('glow-incorrect'), 300);
            }
            synth.playError();
            this.dom.typingText.parentElement.classList.add('shake');
            setTimeout(() => {
                this.dom.typingText.parentElement.classList.remove('shake');
            }, 200);
        } else {
            if (keyEl) {
                keyEl.classList.add('glow-incorrect');
                setTimeout(() => keyEl.classList.remove('glow-incorrect'), 300);
            }
            if (isAltGrActive) {
                const altEl = document.getElementById('AltRight');
                const ctrlL = document.getElementById('ControlLeft');
                const altL = document.getElementById('AltLeft');
                if (altEl) {
                    altEl.classList.add('glow-incorrect');
                    setTimeout(() => altEl.classList.remove('glow-incorrect'), 300);
                }
                if (ctrlL) {
                    ctrlL.classList.add('glow-incorrect');
                    setTimeout(() => ctrlL.classList.remove('glow-incorrect'), 300);
                }
                if (altL) {
                    altL.classList.add('glow-incorrect');
                    setTimeout(() => altL.classList.remove('glow-incorrect'), 300);
                }
            }
            this.processIncorrectKeystroke();

            if (typedChar && typedChar !== ' ' && typedChar !== '\u200B') {
                const feedbackBox = document.getElementById('stat-last-pressed');
                if (feedbackBox) {
                    feedbackBox.style.borderColor = '#ff3333';
                    feedbackBox.style.color = '#ff3333';
                    setTimeout(() => {
                        if (feedbackBox.style.borderColor === 'rgb(255, 51, 51)' || feedbackBox.style.borderColor === '#ff3333') {
                            feedbackBox.style.borderColor = '#00e5ff';
                            feedbackBox.style.color = '#00e5ff';
                        }
                    }, 400);
                }
            }
        }
    }

    handleKeyUp(e) {
        const isAltGrActive = e.altKey; // AltGr on Windows, Option on Mac

        if (e.key === 'Shift') {
            this.dom.keyboard.classList.remove('shift-active');
            const shiftL = document.getElementById('ShiftLeft');
            const shiftR = document.getElementById('ShiftRight');
            if (shiftL) shiftL.classList.remove('active');
            if (shiftR) shiftR.classList.remove('active');
            return;
        }

        if (e.key === 'Alt' || e.key === 'AltGraph' || e.key === 'Control') {
            if (!isAltGrActive) {
                const altEl = document.getElementById('AltRight');
                if (altEl) altEl.classList.remove('active');
                this.updateVirtualKeyboardLabels(false);
            }
            return;
        }

        const keyEl = document.getElementById(e.code);
        if (keyEl) {
            keyEl.classList.remove('active');
        }
    }

    processCorrectKeystroke() {
        this.correctCharsTyped++;
        this.typedIndex++;
        this.successfulClears++;

        this.score += 10;
        synth.playClick();
        const finishedCleanWord = this.checkWordFinished();
        const typedChar = this.textCodepoints[this.typedIndex - 1];
        if (typedChar === '\u200B') synth.sfx('space');
        else if (typedChar === ' ') synth.sfx('gap');
        let lineFinished = false;
        this.renderPromptSlab();

        if (['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson)) {
            // Clear the static obstacle at this index
            if (this.activeObstacles && this.typedIndex - 1 < this.activeObstacles.length) {
                const target = this.activeObstacles[this.typedIndex - 1];
                if (target && target.el) {
                    target.el.classList.add('crumble');
                    // Play specific animation depending on type
                    const move = target.type === 'gap' || target.type === 'spike' ? 'jump' : target.type === 'sentinel' ? 'stomp' : 'smash';
                    this.triggerExplorerAction(move);
                    synth.sfx(move);
                    this.spawnCoin(target.x);
                }

                // Scroll the cleared target and the queue left so the next target lands
                // where the cleared one stood; the explorer seems to run past it
                const next = this.activeObstacles[this.typedIndex];
                const step = next && target ? next.x - target.x : 150;
                for (let i = this.typedIndex - 1; i < this.activeObstacles.length; i++) {
                    const o = this.activeObstacles[i];
                    o.x -= step;
                    o.el.style.transition = 'left 0.4s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.3s ease';
                    o.el.style.left = `${o.x}px`;
                }
                this.updateObstacleVisibility();
                this.advanceWorld(step);
            } else {
                this.triggerExplorerAction('attack');
            }
        } else if (this.advanceWordEnemies()) {
            // A whole word typed: the front enemy is defeated and the explorer moves on
        } else {
            // Jump Explorer on typing vowels/combining signs, jump/attack on consonants
            const char = this.textCodepoints[this.typedIndex - 1];
            if (['ក', 'ខ', 'គ', 'ឃ', 'ង', 'ច', 'ឆ', 'ជ', 'ឈ', 'ញ', 'ដ', 'ឋ', 'ឌ', 'ឍ', 'ណ', 'ត', 'ថ', 'ទ', 'ធ', 'ន', 'ប', 'ផ', 'ព', 'ភ', 'ម', 'យ', 'រ', 'ល', 'វ', 'ស', 'ហ', 'ឡ', 'អ'].includes(char)) {
                this.triggerExplorerAction('attack');
            } else if (['ា', 'ិ', 'ី', 'ឹ', 'ឺ', 'ុ', 'ូ', 'ួ', 'ើ', 'ឿ', 'ៀ', 'េ', 'ែ', 'ៃ', 'ោ', 'ៅ', '្', '់', 'ំ', 'ះ'].includes(char)) {
                this.triggerExplorerAction('jump');
            }
            this.spawnCoin(this.dom.explorer.offsetLeft + 30);
        }

        const isIsolatedTargetMode = ['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson);
        if (isIsolatedTargetMode) {
            let totalRequiredClears = 38;
            if (this.currentLesson === 'consonants') totalRequiredClears = 66;
            else if (this.currentLesson === 'independent_vowels') totalRequiredClears = 21;
            else if (this.currentLesson === 'subscripts') totalRequiredClears = 32;
            
            if (this.successfulClears >= totalRequiredClears) {
                this.showLevelCompleteScreen();
            } else if (this.typedIndex >= this.textCodepoints.length) {
                lineFinished = true;
                this.loadNextText();
            } else {
                this.updateNextCharacterHint();
                this.updateStatsDisplay();
            }
        } else {
            if (this.typedIndex >= this.textCodepoints.length) {
                this.phrasesCleared++;
                const targetPhrases = this.getTargetPhrases();

                if (targetPhrases && this.phrasesCleared >= targetPhrases) {
                    this.showLevelCompleteScreen();
                } else {
                    lineFinished = true;
                    this.loadNextText();
                }
            } else {
                this.updateNextCharacterHint();
                this.updateStatsDisplay();
            }
        }

        // Reward chime, unless the results screen just opened with its own
        if (this.isPaused) return;
        if (lineFinished) synth.sfx('line');
        else if (finishedCleanWord) synth.playSuccess();
    }

    // True when the key just typed completed a whole word without a mistake in it
    checkWordFinished() {
        const isSeparator = c => c === undefined || /^[\u200B\s។៕?!,៖]$/.test(c);
        const typed = this.textCodepoints[this.typedIndex - 1];
        let finished;
        if (['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson)) {
            // One obstacle is one letter or one word; only words (several letters) count
            finished = Array.from(typed).length > 1 && !GAME_LESSONS.vowels.includes(typed);
        } else {
            finished = !isSeparator(typed) && (isSeparator(this.textCodepoints[this.typedIndex]) || this.wordBreaks.has(this.typedIndex));
        }
        const clean = finished && !this.wordHasMistake;
        if (finished || ['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson)) this.wordHasMistake = false;
        return clean;
    }

    processIncorrectKeystroke() {
        this.wordHasMistake = true;
        if (this.isWordLesson()) {
            // Show the letter that was missed in red until it is typed correctly
            this.typoAtIndex = this.typedIndex;
            this.renderPromptSlab();
        }
        // ALWAYS increment errors and penalize score immediately for all lessons
        this.errorsCount++;
        this.incorrectKeyPressCount++; 
        this.score = Math.max(0, this.score - 5);
        this.updateStatsDisplay();

        // Wrong key: the explorer wobbles and looks sad; the target just keeps waiting
        this.triggerExplorerAction('wobble');
        this.showMood();

        if (['consonants', 'vowels', 'independent_vowels', 'subscripts'].includes(this.currentLesson)) {
            // Shake prompt slab for immediate visual feedback of typo
            this.dom.typingText.parentElement.classList.add('shake');
            setTimeout(() => {
                this.dom.typingText.parentElement.classList.remove('shake');
            }, 200);
            
            synth.playError();
            return;
        }

        synth.playError();

        // Shake prompt slab
        this.dom.typingText.parentElement.classList.add('shake');
        setTimeout(() => {
            this.dom.typingText.parentElement.classList.remove('shake');
        }, 200);
    }

    showLevelCompleteScreen() {
        this.isPaused = true;
        this.pauseRunnerAnimations();
        clearInterval(this.timerInterval);

        synth.sfx('complete');

        // Populate final stats
        this.updateStatsDisplay();
        this.dom.completeScore.innerText = this.score;
        this.dom.completeWpm.innerText = this.dom.wpm.innerText;
        this.dom.completeErrors.innerText = this.dom.errors ? this.dom.errors.innerText : this.errorsCount;
        this.dom.completeAccuracy.innerText = this.dom.accuracy.innerText;
        document.getElementById('modal-time-elapsed').innerText = this.dom.time.innerText;

        window.dispatchEvent(new CustomEvent('lesson-complete', { detail: this.currentLesson })); // the menu recommends the next one

        this.dom.levelCompleteOverlay.classList.remove('hide');
    }

    triggerExplorerAction(action) {
        this.dom.explorer.classList.remove('jump', 'attack', 'smash', 'stumble', 'stomp', 'wobble');
        // Force reflow
        void this.dom.explorer.offsetWidth;
        this.dom.explorer.classList.add(action);

        const duration = action === 'stumble' ? 700 : 500;
        setTimeout(() => {
            this.dom.explorer.classList.remove(action);
        }, duration);
    }

    pauseRunnerAnimations() {
        // The world only moves in advanceWorld(), so pausing just stops a run in progress
        this.isRunnerActive = false;
        this.dom.explorer.classList.remove('running');
    }

    resumeRunnerAnimations() {
        this.isRunnerActive = true;
    }

    // Scroll the world forward and play the run cycle, so the explorer looks like he
    // runs to the next target. Called only on a correct key.
    advanceWorld(distance) {
        this.worldX = (this.worldX || 0) + distance;
        this.dom.explorer.parentElement.style.setProperty('--world-x', `${this.worldX}px`);

        this.dom.explorer.classList.add('running');
        clearTimeout(this.runTimer);
        this.runTimer = setTimeout(() => this.dom.explorer.classList.remove('running'), 450);
    }

    // Coin reward rising from a cleared target (x is a left position in the stage)
    spawnCoin(x) {
        const coin = document.createElement('div');
        coin.className = 'coin-pop';
        coin.style.left = `${x}px`;
        const stage = this.dom.explorer.parentElement;
        stage.appendChild(coin);
        coin.addEventListener('animationend', () => coin.remove());
        setTimeout(() => coin.remove(), 700);
        // Fast typists (or a throttled background tab) must not pile up coins
        const coins = stage.querySelectorAll('.coin-pop');
        for (let i = 0; i < coins.length - 6; i++) coins[i].remove();
    }

    // Short-lived sad face bubble over the explorer's head (pixel sprite, see .mood-bubble)
    showMood() {
        const old = this.dom.explorer.querySelector('.mood-bubble');
        if (old) old.remove();
        const bubble = document.createElement('div');
        bubble.className = 'mood-bubble';
        this.dom.explorer.appendChild(bubble);
        setTimeout(() => bubble.remove(), 800);
    }

    setVirtualShift(active) {
        this.dom.keyboard.classList.toggle('shift-active', active);
        ['ShiftLeft', 'ShiftRight'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.toggle('active', active);
        });
    }

    // Allow virtual keyboard mouse/touch clicks
    setupVirtualKeyboardClicks() {
        const keys = document.querySelectorAll('.key');
        keys.forEach(key => {
            key.addEventListener('mousedown', () => {
                // Simulate typing based on key code
                const keyId = key.id;

                // On-screen Shift applies to the next key clicked
                if (keyId === 'ShiftLeft' || keyId === 'ShiftRight') {
                    this.setVirtualShift(!this.dom.keyboard.classList.contains('shift-active'));
                    return;
                }

                let simulatedEvent = {
                    code: keyId,
                    key: "",
                    shiftKey: this.dom.keyboard.classList.contains('shift-active'),
                    preventDefault: () => { },
                    target: document.body
                };

                // Find English key key-mappings
                const mapping = Object.values(activeLayoutData || {}).find(k => k.code === keyId && k.shift === simulatedEvent.shiftKey);
                if (mapping) {
                    simulatedEvent.key = mapping.char;
                } else {
                    // Fallbacks for special keys
                    if (keyId === 'Space') simulatedEvent.key = ' ';
                    else if (keyId === 'Backspace') simulatedEvent.key = 'Backspace';
                    else if (keyId === 'Enter') simulatedEvent.key = 'Enter';
                }

                this.handleKeyDown(simulatedEvent);
                if (simulatedEvent.shiftKey) this.setVirtualShift(false);
            });

            key.addEventListener('mouseup', () => {
                const keyId = key.id;
                if (keyId === 'ShiftLeft' || keyId === 'ShiftRight') return;
                this.handleKeyUp({ code: keyId, key: "" });
            });
        });
    }
}

// Instantiate game engine on page load
window.addEventListener('DOMContentLoaded', async () => {
    await loadLayout('nida');
    await loadLessons();
    const game = new TypingAdventureGame();
    window.gameInstance = game;
    game.init();
});
