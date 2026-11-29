// Gravitasi — Sandbox Runtuh: keyboard + pointer input.
// One-shot presses are queued as bit flags and taken once by the loop.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESET = 4;
export const ACTION_GRAVITY = 8;
export const ACTION_WIND = 16;
export const ACTION_CLEAR = 32;
export const ACTION_MUTE = 64;

export function createInput(canvas) {
  let actions = 0;
  const mouse = { x: FIELD.width / 2, y: 300, down: false, clicked: false, clickX: 0, clickY: 0, rightClicked: false };
  const keys = { digit: 0, modeDigit: 0 };

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * FIELD.width, y: ((e.clientY - r.top) / r.height) * FIELD.height };
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    switch (e.code) {
      case 'Space': case 'Enter': actions |= ACTION_CONFIRM; e.preventDefault(); break;
      case 'KeyP': case 'Escape': actions |= ACTION_PAUSE; break;
      case 'KeyR': actions |= ACTION_RESET; break;
      case 'KeyG': actions |= ACTION_GRAVITY; break;
      case 'KeyW': actions |= ACTION_WIND; break;
      case 'KeyC': actions |= ACTION_CLEAR; break;
      case 'KeyM': actions |= ACTION_MUTE; break;
      case 'Digit1': case 'Digit2': case 'Digit3': case 'Digit4':
      case 'Digit5': case 'Digit6': case 'Digit7':
        keys.digit = Number(e.code.slice(5)); break;
      case 'Digit8': case 'Digit9': break;
      default: break;
    }
    // Mode keys are the same digits when the title screen is up; the loop
    // decides by screen. Also allow F1-F4 style: use keys 1-4 on title.
  });
  window.addEventListener('blur', () => { mouse.down = false; });

  canvas.addEventListener('pointerdown', (e) => {
    const p = canvasPos(e);
    mouse.x = p.x; mouse.y = p.y; mouse.down = true;
    if (e.button === 2) { mouse.rightClicked = true; return; }
    mouse.clicked = true; mouse.clickX = p.x; mouse.clickY = p.y;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = canvasPos(e);
    mouse.x = p.x; mouse.y = p.y;
  });
  canvas.addEventListener('pointerup', () => { mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    mouse.wheel = (mouse.wheel ?? 0) + (e.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  return {
    mouse, keys,
    takeActions() { const t = actions; actions = 0; return t; },
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    takeRightClick() { const t = mouse.rightClicked; mouse.rightClicked = false; return t; },
    takeDigit() { const t = keys.digit; keys.digit = 0; return t; },
    takeWheel() { const t = mouse.wheel ?? 0; mouse.wheel = 0; return t; },
  };
}
