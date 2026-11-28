// The diver's body: an axis-aligned box moved one axis at a time against the block grid. On land it
// walks and jumps; in flooded cells it sinks gently and can kick upward. The 8-second air timer asks
// `submerged()` whether the head is under the tide.
import { PLAYER, REACH } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1, inWater: false };

  /** Drop the diver onto the ground at tile column x. */
  function spawn(x) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = world.topAt(x) - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.facing = 1;
    body.inWater = false;
  }

  // Does the body box, moved to x,y, overlap any solid block?
  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) {
        if (world.solid(cx, cy)) return true;
      }
    }
    return false;
  }

  const floodedAt = (x, y) => world.flooded(Math.floor(x), Math.floor(y));

  /** One fixed step. `move` is -1, 0 or 1 and `jump` is whether the jump control is held. */
  function update(dt, move, jump) {
    const feet = body.y + PLAYER.height * 0.8;
    body.inWater = floodedAt(body.x + PLAYER.width / 2, feet);
    const speed = body.inWater ? PLAYER.speed * 0.72 : PLAYER.speed;

    body.vx = move * speed;
    if (move !== 0) body.facing = move;

    if (body.inWater) {
      // Water slows the fall and lets a held jump push back up.
      body.vy = Math.min(body.vy + PLAYER.gravity * 0.18 * dt, 3.2);
      if (jump) body.vy = Math.max(body.vy - PLAYER.swim * 3.4 * dt, -3.6);
    } else {
      if (jump && body.onGround) body.vy = -PLAYER.jump;
      body.vy = Math.min(body.vy + PLAYER.gravity * dt, 28);
    }

    const nextX = body.x + body.vx * dt;
    if (blocked(nextX, body.y)) body.vx = 0;
    else body.x = nextX;

    const nextY = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, nextY)) {
      body.y = nextY;
    } else {
      if (body.vy > 0) {
        body.y = Math.floor(nextY + PLAYER.height) - PLAYER.height - 0.001;
        body.onGround = true;
      } else {
        body.y = Math.ceil(nextY);
      }
      body.vy = 0;
    }

    // Never walk out of the map.
    body.x = Math.max(0.001, Math.min(world.width - PLAYER.width - 0.001, body.x));
    const touchingEdge = body.x <= 0.002 || body.x >= world.width - PLAYER.width - 0.002;
    return { hitWall: touchingEdge };
  }

  /** Middle of the body, in tile coordinates. */
  function center() {
    return { x: body.x + PLAYER.width / 2, y: body.y + PLAYER.height / 2 };
  }

  /** Head under the tide? This is what the air timer counts. */
  function submerged() {
    return floodedAt(body.x + PLAYER.width / 2, body.y + 0.18);
  }

  /** Is tile x,y within arm's reach of the body's middle? */
  function reaches(cx, cy) {
    const c = center();
    return Math.hypot(cx + 0.5 - c.x, cy + 0.5 - c.y) <= REACH;
  }

  /** Does the body box touch tile x,y? Used to refuse placing a block inside yourself. */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  return { body, spawn, update, center, reaches, overlaps, submerged };
}
