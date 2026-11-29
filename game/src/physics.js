// Gravitasi — Sandbox Runtuh: a small deterministic rigid-body engine.
// Oriented boxes and circles, SAT collisions, impulses with friction and
// restitution, fixed 1/60 s steps. No library, no Math.random (the caller
// passes its seeded rng for anything random). All angles in radians.
import { FIELD } from './config.js';

let nextId = 1;

export function makeBody(spec) {
  const area = spec.kind === 'circle' ? Math.PI * spec.r * spec.r : spec.w * spec.h;
  const mass = spec.static ? 0 : Math.max(0.05, (area * (spec.density ?? 1)) / 1000);
  const inertia = spec.static ? 0
    : spec.kind === 'circle' ? 0.5 * mass * spec.r * spec.r
    : (mass * (spec.w * spec.w + spec.h * spec.h)) / 12;
  return {
    id: nextId++,
    kind: spec.kind, type: spec.type ?? 'part',
    x: spec.x, y: spec.y, vx: 0, vy: 0, angle: spec.angle ?? 0, av: 0,
    w: spec.w ?? 0, h: spec.h ?? 0, r: spec.r ?? 0,
    mass, invMass: mass === 0 ? 0 : 1 / mass,
    invInertia: inertia === 0 ? 0 : 1 / inertia,
    friction: spec.friction ?? 0.5, rest: spec.rest ?? 0.1,
    static: !!spec.static, lift: !!spec.lift, bomb: !!spec.bomb,
    color: spec.color ?? '#888', dark: spec.dark ?? '#555',
    fuse: spec.bomb ? 6 : 0, dead: false,
    startX: spec.x, startY: spec.y, startAngle: spec.angle ?? 0,
    knocked: false, playerBuilt: !!spec.playerBuilt,
  };
}

function boxCorners(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  return pts.map(([lx, ly]) => ({ x: b.x + lx * c - ly * s, y: b.y + lx * s + ly * c }));
}
function boxAxes(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [{ x: c, y: s }, { x: -s, y: c }];
}
function project(points, ax) {
  let min = Infinity, max = -Infinity;
  for (const p of points) {
    const d = p.x * ax.x + p.y * ax.y;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}
function pointInBox(p, b) {
  const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
  const dx = p.x - b.x, dy = p.y - b.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  return Math.abs(lx) <= b.w / 2 + 0.5 && Math.abs(ly) <= b.h / 2 + 0.5;
}

function applyImpulse(b, jx, jy, px, py) {
  if (b.invMass === 0) return;
  b.vx += jx * b.invMass;
  b.vy += jy * b.invMass;
  const rx = px - b.x, ry = py - b.y;
  b.av += b.invInertia * (rx * jy - ry * jx);
}

function positionalCorrect(a, b, nx, ny, pen, px, py) {
  // Positional correction, split by inverse mass.
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  const corr = Math.max(pen - 0.2, 0) * 0.8 / totalInv;
  a.x -= nx * corr * a.invMass; a.y -= ny * corr * a.invMass;
  b.x += nx * corr * b.invMass; b.y += ny * corr * b.invMass;
}

function resolveContact(a, b, nx, ny, pen, px, py) {
  positionalCorrect(a, b, nx, ny, pen, px, py);
  return impulseAt(a, b, nx, ny, px, py);
}

// Velocity impulse at one contact point (normal + friction). Returns the
// impact speed (0 when separating). A box-box pair calls this once per
// contact point, so a beam resting on two boxes gets two impulses whose
// torques cancel instead of one off-centre impulse that tips it.
function impulseAt(a, b, nx, ny, px, py) {
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return 0;
  // Relative velocity at the contact point.
  const rax = px - a.x, ray = py - a.y, rbx = px - b.x, rby = py - b.y;
  const avx = a.vx - a.av * ray, avy = a.vy + a.av * rax;
  const bvx = b.vx - b.av * rby, bvy = b.vy + b.av * rbx;
  let rvx = bvx - avx, rvy = bvy - avy;
  const vn = rvx * nx + rvy * ny;
  if (vn > 0) return 0;
  const rest = vn < -40 ? Math.max(a.rest, b.rest) : 0;
  const raCn = rax * ny - ray * nx, rbCn = rbx * ny - rby * nx;
  const massSum = totalInv + raCn * raCn * a.invInertia + rbCn * rbCn * b.invInertia;
  const jn = -(vn * (1 + rest)) / massSum;
  applyImpulse(a, -nx * jn, -ny * jn, px, py);
  applyImpulse(b, nx * jn, ny * jn, px, py);
  // Friction.
  rvx = (b.vx - b.av * rby) - (a.vx - a.av * ray);
  rvy = (b.vy + b.av * rbx) - (a.vy + a.av * rax);
  const tx = -ny, ty = nx;
  const vt = rvx * tx + rvy * ty;
  const raCt = rax * ty - ray * tx, rbCt = rbx * ty - rby * tx;
  const massT = totalInv + raCt * raCt * a.invInertia + rbCt * rbCt * b.invInertia;
  const mu = Math.sqrt(a.friction * b.friction);
  let jt = -vt / massT;
  jt = Math.max(-jn * mu, Math.min(jn * mu, jt));
  applyImpulse(a, -tx * jt, -ty * jt, px, py);
  applyImpulse(b, tx * jt, ty * jt, px, py);
  return -vn;
}

function collideBoxBox(a, b) {
  const ca = boxCorners(a), cb = boxCorners(b);
  const axes = [...boxAxes(a), ...boxAxes(b)];
  let minPen = Infinity, best = null;
  for (const ax of axes) {
    const pa = project(ca, ax), pb = project(cb, ax);
    const pen = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (pen <= 0) return 0;
    if (pen < minPen) { minPen = pen; best = ax; }
  }
  // Normal must point from A to B.
  let nx = best.x, ny = best.y;
  const dx = b.x - a.x, dy = b.y - a.y;
  if (dx * nx + dy * ny < 0) { nx = -nx; ny = -ny; }
  // Contact points: vertices of each box inside the other (deduped).
  // Positional correction once, at the average point; then a velocity
  // impulse at every point, so a resting stack gets two opposing torques.
  const pts = [];
  for (const p of ca) if (pointInBox(p, b)) pts.push(p);
  for (const p of cb) if (pointInBox(p, a)) pts.push(p);
  const uniq = [];
  for (const p of pts) {
    if (!uniq.some((q) => Math.abs(q.x - p.x) < 1 && Math.abs(q.y - p.y) < 1)) uniq.push(p);
  }
  const use = uniq.length > 0 ? uniq : [{ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }];
  const ax = use.reduce((s, p) => s + p.x, 0) / use.length;
  const ay = use.reduce((s, p) => s + p.y, 0) / use.length;
  positionalCorrect(a, b, nx, ny, minPen, ax, ay);
  let impact = 0;
  for (const p of use) impact = Math.max(impact, impulseAt(a, b, nx, ny, p.x, p.y));
  return impact;
}

function collideCircleBox(c, b) {
  const cos = Math.cos(-b.angle), sin = Math.sin(-b.angle);
  const dx = c.x - b.x, dy = c.y - b.y;
  const lx = dx * cos - dy * sin, ly = dx * sin + dy * cos;
  const qx = Math.max(-b.w / 2, Math.min(b.w / 2, lx));
  const qy = Math.max(-b.h / 2, Math.min(b.h / 2, ly));
  let ddx = lx - qx, ddy = ly - qy;
  let dist = Math.hypot(ddx, ddy);
  let nx, ny, pen;
  if (dist > 0.001) {
    if (dist >= c.r) return 0;
    nx = ddx / dist; ny = ddy / dist; pen = c.r - dist;
  } else {
    // Centre inside the box: push out along the shallowest axis.
    const px = b.w / 2 - Math.abs(lx), py = b.h / 2 - Math.abs(ly);
    if (px < py) { nx = lx >= 0 ? 1 : -1; ny = 0; pen = px + c.r; }
    else { nx = 0; ny = ly >= 0 ? 1 : -1; pen = py + c.r; }
  }
  const c2 = Math.cos(b.angle), s2 = Math.sin(b.angle);
  const wx = nx * c2 - ny * s2, wy = nx * s2 + ny * c2;
  const px = c.x - wx * (c.r - pen / 2), py = c.y - wy * (c.r - pen / 2);
  // resolveContact expects normal from A (circle) to B (box): flip.
  return resolveContact(c, b, -wx, -wy, pen, px, py);
}

function collideCircleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = a.r + b.r;
  if (dist >= min || dist < 0.001) return 0;
  const nx = dx / dist, ny = dy / dist;
  return resolveContact(a, b, nx, ny, min - dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
}

export function collide(a, b) {
  if (a.dead || b.dead) return 0;
  if (a.kind === 'box' && b.kind === 'box') return collideBoxBox(a, b);
  if (a.kind === 'circle' && b.kind === 'circle') return collideCircleCircle(a, b);
  if (a.kind === 'circle') return collideCircleBox(a, b);
  return collideCircleBox(b, a);
}

export function stepBodies(bodies, dt, gravity, wind, elapsed) {
  for (const b of bodies) {
    if (b.dead || b.static) continue;
    let ay = gravity;
    if (b.lift) ay = -gravity - 180; // balloons float against gravity
    let ax = 0;
    if (wind !== 0) ax = wind * (0.6 + 0.4 * Math.sin(elapsed * 0.7 + b.y * 0.01));
    b.vy += ay * dt;
    b.vx += ax * dt;
    b.vx *= 0.9995; b.vy *= 0.9995; b.av *= 0.9995;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 1400) { b.vx *= 1400 / sp; b.vy *= 1400 / sp; }
    if (b.av > 12) b.av = 12; if (b.av < -12) b.av = -12;
    b.x += b.vx * dt; b.y += b.vy * dt; b.angle += b.av * dt;
    // Keep bodies inside the world; the floor/walls are static bodies, this
    // is only a safety net for a body knocked clean out.
    if (b.y > FIELD.height + 200 || b.y < -300) { b.dead = true; }
    if (b.x < -200 || b.x > FIELD.width + 200) { b.dead = true; }
  }
  // Rest damping: a body barely moving is a body at rest — bleed its small
  // velocities away instead of letting contact jitter accumulate into a
  // tip. Fast bodies (thrown balls, explosions) are untouched.
  for (const b of bodies) {
    if (b.dead || b.static) continue;
    const sp = Math.hypot(b.vx, b.vy);
    // Balloons float by lift, not by resting — never damp them, and never
    // damp anything when gravity is off or reversed (things should drift).
    if (!b.lift && gravity > 0 && sp < 30 && Math.abs(b.av) < 0.4) { b.vx *= 0.55; b.vy *= 0.55; b.av *= 0.5; }
  }
  // Solver: 4 iterations of all pairs.
  for (let iter = 0; iter < 4; iter += 1) {
    for (let i = 0; i < bodies.length; i += 1) {
      const a = bodies[i];
      if (a.dead) continue;
      for (let j = i + 1; j < bodies.length; j += 1) {
        const b = bodies[j];
        if (b.dead) continue;
        if (a.static && b.static) continue;
        // Cheap broadphase: bounding circles.
        const ra = a.kind === 'circle' ? a.r : Math.hypot(a.w, a.h) / 2;
        const rb = b.kind === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2;
        const dx = b.x - a.x, dy = b.y - a.y;
        if (dx * dx + dy * dy > (ra + rb) * (ra + rb)) continue;
        collide(a, b);
      }
    }
  }
}
