// Gravitasi — Sandbox Runtuh: boot and the one loop. Input is read every
// frame, the world advances in fixed 1/60 s steps, and the renderer paints
// what is there. Screens: title, play, paused, mission result.
//
// ?seed=N fixes the random pattern. ?shot=start|play|collapse|result (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, FIELD, PARTS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BOOM, EVENT_COIN, EVENT_GOAL, EVENT_HIT, EVENT_KNOCK } from './world.js';
import { ACTION_CLEAR, ACTION_CONFIRM, ACTION_GRAVITY, ACTION_MUTE, ACTION_PAUSE, ACTION_RESET, ACTION_WIND, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const state = world.state;

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* private window */ }
}

function bodyAt(x, y) {
  // Topmost dynamic body near the point (search in reverse draw order).
  for (let i = state.bodies.length - 1; i >= 0; i -= 1) {
    const b = state.bodies[i];
    if (b.dead || b.static) continue;
    if (b.kind === 'circle') {
      if (Math.hypot(b.x - x, b.y - y) <= b.r + 6) return b;
    } else {
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      const dx = x - b.x, dy = y - b.y;
      const lx = dx * c - dy * s, ly = dx * s + dy * c;
      if (Math.abs(lx) <= b.w / 2 + 4 && Math.abs(ly) <= b.h / 2 + 4) return b;
    }
  }
  return null;
}

function inToolbar(x, y) { return y >= 636 && y <= 712 && x >= 8 && x <= FIELD.width - 8; }
function toolbarSlot(x, y) {
  if (!inToolbar(x, y)) return -1;
  const i = Math.floor((x - 20) / 108);
  return i >= 0 && i < PARTS.length && x < 20 + i * 108 + 100 ? i : -1;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  window.__game = { state: 'shot', screen: scene.screen, score: world.state.score, mode: world.state.mode, parts: world.partCount(), goalDone: world.state.goalDone, knocked: world.state.knocked };
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  const ghost = { visible: false, x: 0, y: 0, angle: 0, part: PARTS[0] };
  let grabbed = null;
  let grabDX = 0, grabDY = 0;

  function announce(msg) { if (status) status.textContent = msg; }
  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Main. Mode ${state.mode}.`);
  }
  function endGame() {
    screen = SCREEN_OVER;
    if (state.score > best) { best = state.score; saveBest(best); }
    announce(`Misi selesai. Skor ${state.score}. Terbaik ${best}.`);
  }
  function handleEvents(events) {
    if (events & EVENT_COIN) audio.coin();
    if (events & EVENT_BOOM) audio.boom();
    if (events & EVENT_GOAL) { audio.goal(); endGame(); }
    if (events & EVENT_KNOCK) audio.pop();
  }

  function clickAt(x, y) {
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) { startGame(); return; }
    // Toolbar slot?
    const slot = toolbarSlot(x, y);
    if (slot >= 0) { state.selected = slot; audio.place(); return; }
    // Action buttons row (x 790..1262, y 644..704).
    if (y >= 644 && y <= 704 && x >= 790) {
      const i = Math.floor((x - 790) / 118);
      if (i === 0) { state.paused = !state.paused; screen = state.paused ? SCREEN_PAUSED : SCREEN_PLAY; }
      else if (i === 1) world.cycleGravity();
      else if (i === 2) { state.windOn = !state.windOn; world.say(state.windOn ? 'Angin menyala' : 'Angin mati'); }
      else if (i === 3) { world.reset(); world.say('Mode diulang'); }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const b = bodyAt(x, y);
    if (b) {
      if (b.bomb) { world.explode(b); handleEvents(EVENT_BOOM); return; }
      grabbed = b; grabDX = b.x - x; grabDY = b.y - y;
      b.vx = 0; b.vy = 0; b.av = 0;
      return;
    }
    // Empty space: place the selected part (only above the toolbar).
    if (y < 630) {
      const part = PARTS[state.selected];
      const placed = world.spawnPart(part, x, y, state.ghostAngle, true);
      if (placed) { audio.place(); if (part.bomb) world.say('Bom ditaruh — klik bom untuk meledak'); }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const digit = input.takeDigit();
    if (digit >= 1 && digit <= 4 && screen === SCREEN_TITLE) {
      const modes = ['bebas', 'menara', 'jembatan', 'terbang'];
      world.setMode(modes[digit - 1]);
      startGame();
    } else if (digit >= 1 && digit <= 7) state.selected = digit - 1;
    const wheel = input.takeWheel();
    if (wheel !== 0) state.ghostAngle += wheel * 0.25;
    if (actions & ACTION_MUTE) { const m = audio.toggleMute(); world.say(m ? 'Suara mati' : 'Suara nyala'); }
    if (actions & ACTION_GRAVITY) world.cycleGravity();
    if (actions & ACTION_WIND) { state.windOn = !state.windOn; world.say(state.windOn ? 'Angin menyala' : 'Angin mati'); }
    if (actions & ACTION_RESET) { world.reset(); if (screen === SCREEN_OVER) screen = SCREEN_PLAY; world.say('Mode diulang'); }
    if (actions & ACTION_CLEAR) {
      state.bodies = state.bodies.filter((b) => b.static || !b.playerBuilt);
      world.say('Bagian buatanmu dihapus');
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; state.paused = true; announce('Jeda.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; state.paused = false; announce('Main.'); }
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
    }
    // Pointer.
    const click = input.takeClick();
    if (click) clickAt(click.x, click.y);
    if (input.takeRightClick()) {
      const b = bodyAt(input.mouse.x, input.mouse.y);
      if (b && !b.static) { b.dead = true; world.say('Bagian dihapus'); }
    }
    if (!input.mouse.down) grabbed = null;
    if (grabbed && !grabbed.dead) {
      // Drag the body toward the pointer with a spring.
      const tx = input.mouse.x + grabDX, ty = input.mouse.y + grabDY;
      grabbed.vx = (tx - grabbed.x) * 12;
      grabbed.vy = (ty - grabbed.y) * 12;
      grabbed.av *= 0.8;
    }
    // Ghost preview follows the mouse when over the field.
    const m = input.mouse;
    ghost.visible = screen === SCREEN_PLAY && m.y < 630 && !grabbed;
    ghost.x = m.x; ghost.y = m.y; ghost.angle = state.ghostAngle; ghost.part = PARTS[state.selected];

    if (screen === SCREEN_PLAY && !state.paused) {
      while (accumulator >= STEP) {
        const events = world.step(STEP);
        handleEvents(events);
        accumulator -= STEP;
        if (screen === SCREEN_OVER) break;
      }
    } else if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) { world.step(STEP); accumulator -= STEP; }
    } else {
      accumulator = 0;
    }
    renderer.draw(state, screen, best, ghost);
    window.__game = { state: screen === SCREEN_PLAY ? 'play' : screen === SCREEN_TITLE ? 'title' : screen === SCREEN_PAUSED ? 'paused' : 'over', score: state.score, mode: state.mode, parts: world.partCount(), goalDone: state.goalDone, knocked: state.knocked, coins: state.coinsGot, gravity: state.gravityName };
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; state.paused = true; announce('Jeda.'); }
  });
  announce('Gravitasi. Tekan Enter atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
