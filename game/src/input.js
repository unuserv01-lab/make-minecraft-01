// Everything the player presses. Keyboard: WASD or arrows to walk, W/Space to jump, Q or Tab to swap
// TAMBANG/BANGUN, 1-3 to pick a slot, R restart, M mute, P/Escape pause. A click or tap acts with the
// current tool and holding it keeps striking. On a touch screen the HTML bar feeds the same state.
import { initAudio, isMuted, setMuted } from './audio.js';

export function createInput(canvas, view) {
  const down = new Set();
  const pointer = { x: view.width / 2, y: view.height / 2 };

  // Queued one-shot signals, drained by the main loop each frame.
  let confirm = 0;
  let restart = 0;
  let toggle = 0;
  let slot = -1;
  let mute = 0;
  let pause = 0;
  let click = 0;
  let pointerHeld = false;

  function toView(event) {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * view.width,
      y: ((event.clientY - box.top) / box.height) * view.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    initAudio();
    const first = !event.repeat;
    if (first && (event.code === 'Space' || event.code === 'Enter' || event.code === 'NumpadEnter')) {
      confirm += 1;
    }
    if (first && event.code === 'KeyR') restart += 1;
    if (first && (event.code === 'KeyQ' || event.code === 'Tab')) {
      toggle += 1;
      event.preventDefault();
    }
    if (first && /^Digit[1-3]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    if (first && event.code === 'KeyM') mute += 1;
    if (first && (event.code === 'KeyP' || event.code === 'Escape')) pause += 1;
    down.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space' || event.code === 'Tab') {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => down.delete(event.code));
  window.addEventListener('blur', () => down.clear());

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
    if (event.button === 2) {
      toggle += 1;
    } else {
      click += 1;
      confirm += 1;
    }
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // The pointer may already be gone; nothing to capture then.
      }
    }
    event.preventDefault();
  });

  const release = () => {
    pointerHeld = false;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  window.addEventListener('pointerup', release);

  // On-screen buttons are real DOM elements, so a phone gets large, reliable hit areas.
  function holdButton(id, code) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (event) => {
      initAudio();
      down.add(code);
      el.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    const up = (event) => {
      down.delete(code);
      if (event) event.preventDefault();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }
  holdButton('btn-left', 'KeyA');
  holdButton('btn-right', 'KeyD');
  holdButton('btn-jump', 'KeyW');

  function pressButton(id, action) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (event) => {
      initAudio();
      action(el);
      event.preventDefault();
    });
  }
  pressButton('btn-mode', () => { toggle += 1; });
  pressButton('btn-restart', () => { restart += 1; });
  pressButton('btn-mute', () => { mute += 1; });
  document.querySelectorAll('[data-slot]').forEach((el) => {
    el.addEventListener('pointerdown', (event) => {
      initAudio();
      slot = Number(el.dataset.slot);
      event.preventDefault();
    });
  });

  const touch = (navigator.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window;
  if (touch) document.body.classList.add('touch');
  const modeLabel = document.getElementById('btn-mode');

  /** Mirror the run into the HTML bar: mode text, active slot, counts and mute mark. */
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
      const left = down.has('KeyA') || down.has('ArrowLeft');
      const right = down.has('KeyD') || down.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return down.has('KeyW') || down.has('ArrowUp') || down.has('Space');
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
