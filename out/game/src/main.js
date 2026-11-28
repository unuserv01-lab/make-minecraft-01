// Boot and the one loop: read the controls, advance the game in fixed 1/60 s steps, paint the frame.
// Title, play, paused, won and drowned screens. `?seed=N` fixes the pool; `?shot=start|play|fail|win`
// stages a screenshot scene, paints it twice and sets window.__shotReady.
import { STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON, createGame } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { initAudio, setMuted } from './audio.js';

const MAX_FRAME = 0.25;
const BEST_KEY = 'tidepool-best-score';
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);
// A small handle for debugging and for staged screenshots; it changes no rules.
window.__tidepool = game;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function writeBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

function runShot(name) {
  const pointer = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, pointer, 1 / 60);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  renderer.setTouchUi(input.isTouch);
  let accumulator = 0;
  let last = performance.now();
  let best = readBest();
  let wasWinning = false;
  // A click, tool flip or slot pick waits here until a fixed step actually runs. On a display faster
  // than 60 Hz a frame can pass with accumulator < STEP, and dropping the input there lost it.
  let pendingClick = 0;
  let pendingToggle = 0;
  let pendingSlot = -1;

  // Mute starts off; the browser gives sound only after the first gesture.
  setMuted(false);

  function begin() {
    game.reset();
    game.run.mode = MODE_PLAY;
    wasWinning = false;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator = Math.min(accumulator + Math.min((now - last) / 1000, MAX_FRAME), 0.5);
    last = now;

    input.takeMute();
    const pause = input.takePause();
    const restart = input.takeRestart();
    const confirm = input.takeConfirm();
    pendingToggle += input.takeToggle();
    pendingClick += input.takeClick();
    const slotPick = input.takeSlot();
    if (slotPick >= 0) pendingSlot = slotPick;
    const run = game.run;

    let uiConsumed = restart > 0;
    if (restart > 0) {
      begin();
    } else if (run.mode === MODE_PLAY) {
      if (pause > 0) run.mode = MODE_PAUSED;
    } else if (run.mode === MODE_PAUSED) {
      if (pause > 0 || confirm > 0) {
        run.mode = MODE_PLAY;
        uiConsumed = true;
      }
    } else if (run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST) {
      if (confirm > 0) {
        begin();
        uiConsumed = true;
      }
    }
    // The pointer that starts or resumes a run is UI, not a swing, and nothing outside play should
    // carry a queued action. Clear the queue in both cases.
    if (uiConsumed || run.mode !== MODE_PLAY) {
      pendingClick = 0;
      pendingToggle = 0;
      pendingSlot = -1;
    }

    while (accumulator >= STEP) {
      const cell = game.cellAt(input.pointer.x, input.pointer.y);
      game.step(STEP, {
        move: input.move(),
        jump: input.jump(),
        toggle: pendingToggle > 0,
        slotPick: pendingSlot,
        click: pendingClick,
        digHeld: input.held() && run.mode === MODE_PLAY,
        cell,
      });
      // Spend one queued action per step; the rest wait for the next one.
      if (pendingClick > 0) pendingClick -= 1;
      if (pendingToggle > 0) pendingToggle -= 1;
      pendingSlot = -1;
      accumulator -= STEP;
    }

    if (run.mode === MODE_WON && !wasWinning) {
      wasWinning = true;
      if (run.score > best) {
        best = run.score;
        writeBest(best);
      }
    }

    renderer.draw(game, input.pointer, 1 / 60);
    input.syncUi(game);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  window.addEventListener('pointerdown', () => initAudio(), { once: true });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
