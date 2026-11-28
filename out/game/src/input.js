// Keyboard, mouse and touch. WASD/arrows walk, W or Space jumps, Q or Tab flips TAMBANG/BANGUN,
// 1 to 3 pick a slot, R restarts, M mutes, P pauses. A click or tap acts with the current tool, and
// holding it keeps striking. On a touch screen the HTML buttons feed the same state.
import { initAudio, isMuted, setMuted } from './audio.js';

export function createInput(canvas, view) {
  const held = new Set();
  const pointer = { x: view.width / 2, y: view.height / 2 };
  let confirm = 0;
  let restart = 0;
  let toggle = 0;
  let slot = -1;
  let mute = 0;
  let pause = 0;
  let click = 0;
  let pointerHeld = false;
  let modeLabel = null;

  const toView = (event) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * view.width,
      y: ((event.clientY - box.top) / box.height) * view.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    initAudio();
    if (event.code === 'Space' || event.code === 'Enter' || event.code === 'NumpadEnter') {
      if (!event.repeat) confirm += 1;
    }
    if (event.code === 'KeyR' && !event.repeat) restart += 1;
    if ((event.code === 'KeyQ' || event.code === 'Tab') && !event.repeat) {
      toggle += 1;
      event.preventDefault();
    }
    if (/^Digit[1-3]$/.test(event.code) && !event.repeat) slot = Number(event.code.slice(5)) - 1;
    if (event.code === 'KeyM' && !event.repeat) mute += 1;
    if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) pause += 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space' || event.code === 'Tab') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', (event) => {
    const p = toView(event);
    pointer.x = p.x;
    pointer.y = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    initAudio();
    const p = toView(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointerHeld = true;
    if (event.button === 2) toggle += 1;
    else {
      click += 1;
      confirm += 1;
    }
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(event.pointerId); } catch { /* a pointer already gone */ }
    }
    event.preventDefault();
  });
  const release = () => { pointerHeld = false; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  window.addEventListener('pointerup', release);

  // ---- On-screen buttons (real DOM buttons, so they scale and hit well on a phone) ----
  const bindHold = (id, code) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (event) => {
      initAudio();
      held.add(code);
      el.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    const up = (event) => {
      held.delete(code);
      if (event) event.preventDefault();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  };
  bindHold('btn-left', 'KeyA');
  bindHold('btn-right', 'KeyD');
  bindHold('btn-jump', 'KeyW');

  const tap = (id, fn) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (event) => {
      initAudio();
      fn(el);
      event.preventDefault();
    });
  };
  tap('btn-mode', () => { toggle += 1; });
  tap('btn-restart', () => { restart += 1; });
  tap('btn-mute', () => { mute += 1; });
  document.querySelectorAll('[data-slot]').forEach((el) => {
    el.addEventListener('pointerdown', (event) => {
      initAudio();
      slot = Number(el.dataset.slot);
      event.preventDefault();
    });
  });

  const touch = (navigator.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window;
  if (touch) document.body.classList.add('touch');
  modeLabel = document.getElementById('btn-mode');

  /** Keep the HTML buttons in step with the run: mode label, active slot, counts, mute mark. */
  function syncUi(game) {
    if (modeLabel) modeLabel.textContent = game.run.tool === 'mine' ? 'TAMBANG' : 'BANGUN';
    document.querySelectorAll('[data-slot]').forEach((el) => {
      const i = Number(el.dataset.slot);
      el.classList.toggle('on', game.run.slot === i && game.run.tool === 'build');
      const count = el.querySelector(`[data-count="${i}"]`);
      if (count) count.textContent = String(game.run.bag[i]);
    });
    const muteBtn = document.getElementById('btn-mute');
    if (muteBtn) muteBtn.textContent = isMuted() ? '×)' : '♪';
  }

  return {
    pointer,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    held() {
      return pointerHeld;
    },
    takeClick() {
      const n = click;
      click = 0;
      return n;
    },
    takeSlot() {
      const n = slot;
      slot = -1;
      return n;
    },
    takeToggle() {
      const n = toggle;
      toggle = 0;
      return n;
    },
    takeConfirm() {
      const n = confirm;
      confirm = 0;
      return n;
    },
    takeRestart() {
      const n = restart;
      restart = 0;
      return n;
    },
    takePause() {
      const n = pause;
      pause = 0;
      return n;
    },
    takeMute() {
      const n = mute;
      mute = 0;
      if (n > 0) setMuted(!isMuted());
      return n;
    },
    syncUi,
    isTouch: touch,
  };
}
