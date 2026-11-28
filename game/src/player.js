// The diver: a box that walks, jumps and swims through the block grid, stopped by solid cells on each
// axis in turn. In water it sinks slowly and kicks upward while jump is held. `submerged()` answers
// whether the head is under the tide, which is what the 8 s air timer counts.
import { PLAYER, REACH } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1, inWater: false };

  function spawn(x) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = world.topAt(x) - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.facing = 1;
    body.inWater = false;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    }
    return false;
  }

  const wetCell = (x, y) => world.flooded(Math.floor(x), Math.floor(y));

  /** Advance one step. `move` is -1, 0 or 1; `jump` is held. */
  function update(dt, move, jump) {
    body.inWater = wetCell(body.x + PLAYER.width / 2, body.y + PLAYER.height * 0.8);
    const inWater = body.inWater;
    const speed = inWater ? PLAYER.speed * 0.72 : PLAYER.speed;
    body.vx = move * speed;
    if (move !== 0) body.facing = move;

    if (inWater) {
      // Water breaks the fall and lets the diver kick up against it.
      body.vy = Math.min(body.vy + PLAYER.gravity * 0.18 * dt, 3.2);
      if (jump) body.vy = Math.max(body.vy - PLAYER.swim * 3.4 * dt, -3.6);
    } else {
      if (jump && body.onGround) body.vy = -PLAYER.jump;
      body.vy = Math.min(body.vy + PLAYER.gravity * dt, 28);
    }

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
        body.onGround = true;
      } else body.y = Math.ceil(ny);
      body.vy = 0;
    }
    // Keep the diver inside the grid: no walking out of the world's sides.
    body.x = Math.max(0.001, Math.min(world.width - PLAYER.width - 0.001, body.x));
    return { hitWall: body.x <= 0.002 || body.x >= world.width - PLAYER.width - 0.002 };
  }

  /** The middle of the body, in tile coordinates. */
  function center() {
    return { x: body.x + PLAYER.width / 2, y: body.y + PLAYER.height / 2 };
  }

  /** Whether the head is under water. */
  function submerged() {
    return wetCell(body.x + PLAYER.width / 2, body.y + 0.18);
  }

  function reaches(cx, cy) {
    const c = center();
    return Math.hypot(cx + 0.5 - c.x, cy + 0.5 - c.y) <= REACH;
  }

  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  return { body, spawn, update, center, reaches, overlaps, submerged };
}
