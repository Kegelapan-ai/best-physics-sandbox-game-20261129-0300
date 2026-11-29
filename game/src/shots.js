// Screenshot scenes behind ?shot=start|play|collapse|result. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, so
// the frame is what a short game really looks like and the same seed always
// gives the same frame.
import { PARTS, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function findBomb(world) {
  return world.state.bodies.find((b) => b.type === 'bom' && !b.dead);
}
function findBody(world, type) {
  return world.state.bodies.find((b) => b.type === type && !b.dead && !b.static);
}

/** Set `world` to the named scene and return the screen to draw and best. */
export function stageShot(name, world) {
  const s = world.state;
  if (name === 'play') {
    // Free sandbox mid-action: drop balls + a wheel, let them bounce/roll.
    world.setMode('bebas');
    world.spawnPart(PARTS[3], 420, 180, 0, true);
    world.spawnPart(PARTS[3], 760, 120, 0, true);
    world.spawnPart(PARTS[4], 900, 200, 0, true);
    world.spawnPart(PARTS[0], 640, 260, 0.3, true);
    world.spawnPart(PARTS[1], 340, 200, -0.2, true);
    for (let i = 0; i < 5 * 60; i += 1) world.step(STEP);
    return { screen: SCREEN_PLAY, best: s.score };
  }
  if (name === 'collapse') {
    // Tower mode: plant a bomb at the tower base and detonate it, catch the
    // tower mid-collapse with blocks in the air.
    world.setMode('menara');
    const bomb = world.spawnPart(PARTS[6], 640, 560, 0, true);
    for (let i = 0; i < 1 * 60; i += 1) world.step(STEP);
    if (bomb) world.explode(bomb);
    for (let i = 0; i < 1.1 * 60; i += 1) world.step(STEP);
    return { screen: SCREEN_PLAY, best: s.score };
  }
  if (name === 'result') {
    // Bridge mode: build a bridge, roll the wheel across, catch the result.
    world.setMode('jembatan');
    // Three beams across the gap, each resting on two supports. The last
    // beam ends at x=811, 19 px short of the right cliff (830): the wheel
    // rolls off its end and lands on the cliff top at the same height.
    for (const bx of [485, 615, 745]) world.spawnPart(PARTS[0], bx, 548, 0, true);
    const wheel = findBody(world, 'roda');
    // Drop the wheel onto the bridge already rolling (av = vx / r), so it
    // rolls cleanly instead of sliding and losing speed on landing.
    if (wheel) { wheel.x = 560; wheel.y = 490; wheel.vx = 300; wheel.vy = 0; wheel.av = 300 / 32; }
    for (let i = 0; i < 8 * 60; i += 1) world.step(STEP);
    return { screen: s.goalDone ? SCREEN_OVER : SCREEN_PLAY, best: s.score };
  }
  // Default: start — title screen over the tower scene, settled for 4 s.
  world.setMode('menara');
  for (let i = 0; i < 4 * 60; i += 1) world.step(STEP);
  return { screen: SCREEN_TITLE, best: 0 };
}
