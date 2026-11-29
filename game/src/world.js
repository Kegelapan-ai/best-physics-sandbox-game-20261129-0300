// Gravitasi — Sandbox Runtuh: the game's rules and state, with no drawing
// and no browser in it. Modes, spawning, bombs, coins, scoring, particles.
// step() advances one fixed step and returns what happened as bit flags.
import { FIELD, GRAVITY, PARTS, STEP } from './config.js';
import { makeBody, stepBodies } from './physics.js';

export const EVENT_COIN = 1;
export const EVENT_HIT = 2;      // a hard impact (thud sound)
export const EVENT_BOOM = 4;
export const EVENT_GOAL = 8;     // mission objective completed
export const EVENT_KNOCK = 16;   // a tower block was knocked down

export const MAX_PARTS = 120;

function staticBox(x, y, w, h, type) {
  return makeBody({ kind: 'box', x, y, w, h, static: true, type, color: '#5d4a2e', dark: '#4a3a22', friction: 0.8, rest: 0 });
}

export function createWorld(random) {
  const state = {
    bodies: [], coins: [], particles: [],
    score: 0, best: 0, mode: 'bebas', elapsed: 0,
    gravityName: 'normal', gravity: GRAVITY.normal, wind: 0, windOn: false,
    paused: false, bombsLeft: 3, goalDone: false, goalText: '',
    knocked: 0, coinsGot: 0, message: '', messageT: 0,
    dragBody: null, selected: 0, ghostAngle: 0,
    clouds: [], shake: 0,
  };
  for (let i = 0; i < 6; i += 1) {
    state.clouds.push({ x: random() * FIELD.width, y: 40 + random() * 130, s: 0.6 + random() * 0.9, v: 6 + random() * 10 });
  }

  function addBody(b) { state.bodies.push(b); return b; }
  function addCoin(x, y) {
    state.coins.push({ x, y, vx: (random() - 0.5) * 60, vy: -40, r: 13, spin: random() * 6, active: true });
  }
  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2, v = speed * (0.3 + random() * 0.7);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.5 + random() * 0.5, max: 1, color, size: 2 + random() * 4 });
    }
  }
  function say(text) { state.message = text; state.messageT = 3; }

  function buildBase() {
    state.bodies = []; state.coins = []; state.particles = [];
    state.goalDone = false; state.goalText = ''; state.knocked = 0; state.coinsGot = 0;
    state.bombsLeft = 3; state.dragBody = null;
    addBody(staticBox(FIELD.width / 2, FIELD.groundY + 28, FIELD.width + 80, 56, 'ground'));
    addBody(staticBox(-30, FIELD.height / 2, 60, FIELD.height, 'wall'));
    addBody(staticBox(FIELD.width + 30, FIELD.height / 2, 60, FIELD.height, 'wall'));
  }

  function spawnPart(part, x, y, angle, playerBuilt) {
    const count = state.bodies.filter((b) => !b.static && !b.dead).length;
    if (count >= MAX_PARTS) { say('Sudah 120 bagian — hapus dulu yang lama.'); return null; }
    const spec = {
      kind: part.kind, type: part.id, x, y, angle,
      w: part.w, h: part.h, r: part.r,
      density: part.density, friction: part.friction, rest: part.rest,
      color: part.color, dark: part.dark, lift: !!part.lift, bomb: !!part.bomb,
      playerBuilt,
    };
    return addBody(makeBody(spec));
  }

  function setupFree() {
    buildBase();
    // Two platforms and a starter bridge, plus a coin arc to chase.
    addBody(staticBox(220, 540, 200, 24, 'platform'));
    addBody(staticBox(1060, 540, 200, 24, 'platform'));
    addBody(staticBox(640, 430, 180, 24, 'platform'));
    spawnPart(PARTS[0], 560, 651, 0, false);
    spawnPart(PARTS[0], 700, 651, 0, false);
    spawnPart(PARTS[2], 630, 609, 0, false);
    spawnPart(PARTS[3], 300, 504, 0, false);
    spawnPart(PARTS[4], 980, 496, 0, false);
    spawnPart(PARTS[5], 640, 330, 0, false);
    for (let i = 0; i < 5; i += 1) addCoin(480 + i * 80, 300 - Math.abs(i - 2) * 30);
    state.goalText = 'Bangun sesukamu — koin +10, balok jatuh +25';
  }

  function setupTower() {
    buildBase();
    // A proper tower: 4 levels of boxes with beams between them.
    const cx = 640;
    for (let lvl = 0; lvl < 4; lvl += 1) {
      const y = 635 - lvl * 84; // base box rests on the ground (664 - 29)
      spawnPart(PARTS[2], cx - 45, y, 0, false);
      spawnPart(PARTS[2], cx + 45, y, 0, false);
      spawnPart(PARTS[0], cx, y - 42, 0, false);
    }
    spawnPart(PARTS[3], cx, 304, 0, false); // rests exactly on the top beam (328 - r24)
    spawnPart(PARTS[5], cx - 260, 300, 0, false);
    spawnPart(PARTS[5], cx + 260, 300, 0, false);
    for (let i = 0; i < 4; i += 1) addCoin(180 + i * 60, 620);
    state.goalText = 'Runtuhkan menara! Bom 3x — klik bom untuk meledak';
  }

  function setupBridge() {
    buildBase();
    // Two cliffs with a gap; the ball must reach the flag on the right.
    addBody(staticBox(240, 600, 420, 130, 'cliff'));
    addBody(staticBox(1040, 600, 420, 130, 'cliff'));
    // Three wide stone pillars in the gap, tops at 561 (26 px below the
    // cliff tops): every bridge beam rests on two supports, so no beam end
    // overhangs and no dip forms for the wheel to get stuck in.
    addBody(staticBox(550, 626, 100, 130, 'pillar'));
    addBody(staticBox(680, 626, 100, 130, 'pillar'));
    addBody(staticBox(810, 626, 100, 130, 'pillar'));
    spawnPart(PARTS[4], 180, 503, 0, false); // the wheel that must cross (rests on cliff top 535)
    spawnPart(PARTS[0], 80, 522, 0, false); // spare beams, stacked behind the wheel
    spawnPart(PARTS[0], 80, 496, 0, false);
    spawnPart(PARTS[3], 120, 511, 0, false);
    for (let i = 0; i < 3; i += 1) addCoin(560 + i * 70, 420);
    state.goalText = 'Bangun jembatan di atas tiang, antar roda ke bendera kanan (+500)';
  }

  function setupFlight() {
    buildBase();
    addBody(staticBox(640, 600, 260, 24, 'platform'));
    spawnPart(PARTS[2], 640, 560, 0, false); // cargo to lift
    spawnPart(PARTS[5], 600, 470, 0, false); // balloons above the cargo: they carry it
    spawnPart(PARTS[5], 680, 470, 0, false);
    spawnPart(PARTS[0], 420, 651, 0, false); // spare beam on the ground
    spawnPart(PARTS[3], 300, 600, 0, false);
    for (let i = 0; i < 4; i += 1) addCoin(900 + i * 50, 500 - i * 60);
    state.goalText = 'Balon di atas kotak mengangkatnya — sampai ke bendera langit (+500)';
  }

  function setMode(mode) {
    state.mode = mode;
    state.elapsed = 0;
    state.score = 0;
    if (mode === 'menara') setupTower();
    else if (mode === 'jembatan') setupBridge();
    else if (mode === 'terbang') setupFlight();
    else setupFree();
  }

  function reset() { setMode(state.mode); }

  function explode(bomb) {
    if (!bomb || bomb.dead) return 0;
    bomb.dead = true;
    burst(bomb.x, bomb.y, '#ff9a3d', 26, 420);
    burst(bomb.x, bomb.y, '#3a3f4a', 18, 260);
    burst(bomb.x, bomb.y, '#ffd94d', 14, 520);
    state.shake = 14;
    let events = EVENT_BOOM;
    for (const b of state.bodies) {
      if (b.dead || b.static) continue;
      const dx = b.x - bomb.x, dy = b.y - bomb.y;
      const d = Math.hypot(dx, dy);
      if (d < 300 && d > 1) {
        const f = (1 - d / 300) * 950;
        b.vx += (dx / d) * f; b.vy += (dy / d) * f - 120;
        b.av += (random() - 0.5) * 6;
      }
    }
    say('BOOM!');
    return events;
  }

  function step(dt) {
    let events = 0;
    state.elapsed += dt;
    if (state.messageT > 0) state.messageT -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    // Clouds drift (visual only, deterministic from elapsed).
    for (const c of state.clouds) {
      c.x += c.v * dt;
      if (c.x > FIELD.width + 90) c.x = -90;
    }
    // Bomb fuses tick down.
    for (const b of state.bodies) {
      if (b.bomb && !b.dead && !b.static) {
        b.fuse -= dt;
        if (b.fuse <= 0) events |= explode(b);
      }
    }
    // Two half-steps: halves the gravity added per step, so a stack's upper
    // layers do not lag a full step behind the layer below them.
    stepBodies(state.bodies, dt / 2, state.gravity, state.windOn ? 160 : 0, state.elapsed);
    stepBodies(state.bodies, dt / 2, state.gravity, state.windOn ? 160 : 0, state.elapsed);
    // Balloon carry: a balloon hovering just above a body lifts it (the
    // balloon is tied to the load). The load rises at up to 260 px/s and the
    // balloon slows to match, so a balloon alone shoots up but a loaded one
    // climbs steadily. This is what makes the Terbang mission winnable.
    for (const bal of state.bodies) {
      if (bal.dead || bal.static || bal.type !== 'balon') continue;
      let load = null, bestDy = 200;
      for (const b of state.bodies) {
        if (b.dead || b.static || b === bal) continue;
        const dx = Math.abs(b.x - bal.x), dy = b.y - bal.y;
        if (dx < 70 && dy > 0 && dy < bestDy) { load = b; bestDy = dy; }
      }
      if (load) {
        // Glue the balloon to its load: same rise speed, and pull the
        // balloon back to 85 px above the load so the coupling never breaks.
        load.vy = Math.max(load.vy - 1400 * dt, -260);
        bal.vy = load.vy;
        bal.x += (load.x - bal.x) * 2 * dt;
        bal.y += (load.y - 85 - bal.y) * 3 * dt;
      }
    }
    // Coins fall, spin, get collected on touch.
    for (const coin of state.coins) {
      if (!coin.active) continue;
      coin.spin += dt * 5;
      coin.vy += state.gravity * dt * 0.6;
      coin.x += coin.vx * dt; coin.y += coin.vy * dt;
      if (coin.y > FIELD.groundY - coin.r) { coin.y = FIELD.groundY - coin.r; coin.vy *= -0.4; coin.vx *= 0.8; }
      for (const b of state.bodies) {
        if (b.dead || b.static) continue;
        const rr = coin.r + (b.kind === 'circle' ? b.r : 30);
        if (Math.abs(b.x - coin.x) < rr && Math.abs(b.y - coin.y) < rr) {
          coin.active = false;
          state.score += 10; state.coinsGot += 1;
          burst(coin.x, coin.y, '#f2c94c', 10, 200);
          events |= EVENT_COIN;
          break;
        }
      }
    }
    // Tower scoring: a non-static block that moved far or tipped counts once.
    if (state.mode === 'menara') {
      for (const b of state.bodies) {
        if (b.dead || b.static || b.knocked || b.type === 'balon' || b.type === 'bola') continue;
        const moved = Math.hypot(b.x - b.startX, b.y - b.startY);
        const tipped = Math.abs(b.angle - b.startAngle) > 0.45;
        if (moved > 70 || tipped) {
          b.knocked = true;
          state.knocked += 1; state.score += 25;
          events |= EVENT_KNOCK;
          burst(b.x, b.y, '#d9a45f', 8, 180);
        }
      }
      if (state.knocked >= 10 && !state.goalDone) {
        state.goalDone = true; state.score += 200;
        say('MENARA RUNTUH! Bonus +200');
        events |= EVENT_GOAL;
      }
    }
    // Bridge goal: a wheel/ball reaches the flag zone on the right cliff.
    if (state.mode === 'jembatan' && !state.goalDone) {
      for (const b of state.bodies) {
        if (!b.dead && !b.static && (b.type === 'roda' || b.type === 'bola') && b.x > 980 && b.y < 560) {
          state.goalDone = true; state.score += 500;
          say('RODA SAMPAI! +500 — misi selesai!');
          burst(1040, 480, '#58c96b', 30, 320);
          events |= EVENT_GOAL;
          break;
        }
      }
    }
    // Flight goal: any cargo box lifted above y < 150.
    if (state.mode === 'terbang' && !state.goalDone) {
      for (const b of state.bodies) {
        if (!b.dead && !b.static && b.type === 'kotak' && b.y < 150) {
          state.goalDone = true; state.score += 500;
          say('MUATAN TERBANG! +500 — misi selesai!');
          burst(b.x, b.y, '#58c96b', 30, 320);
          events |= EVENT_GOAL;
          break;
        }
      }
    }
    // Particles fade.
    for (const p of state.particles) {
      p.life -= dt; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    state.bodies = state.bodies.filter((b) => !b.dead);
    return events;
  }

  function cycleGravity() {
    const order = ['normal', 'low', 'zero', 'reverse'];
    const i = (order.indexOf(state.gravityName) + 1) % order.length;
    state.gravityName = order[i];
    state.gravity = GRAVITY[state.gravityName];
    say(state.gravityName === 'normal' ? 'Gravitasi normal' : state.gravityName === 'low' ? 'Gravitasi rendah — melayang!' : state.gravityName === 'zero' ? 'Tanpa gravitasi!' : 'Gravitasi terbalik!');
  }

  setMode('bebas');
  return {
    state, setMode, reset, step, spawnPart, explode, cycleGravity, burst, say,
    partCount() { return state.bodies.filter((b) => !b.static && !b.dead).length; },
  };
}
export { STEP };
