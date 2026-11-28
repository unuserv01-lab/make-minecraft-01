// The screenshot scenes behind ?shot=start|play|fail|win. Each one builds a real state from the seed
// and runs the real rules forward, so the same seed always gives the same frame.
import {
  AIR, FLAG, SAND, SHELL_GOAL, STEP, TIDE, TILE,
} from './config.js';
import { MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON, TOOL_MINE } from './game.js';

const idle = (over = {}) => ({
  move: 0, jump: false, toggle: false, slotPick: -1, click: 0, digHeld: false,
  cell: { x: 0, y: 0 }, ...over,
});

function advance(game, seconds) {
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, idle());
}

/** Put the diver at a tile column, standing on that column's ground. */
function standAt(game, column, height = 1.66) {
  const b = game.player.body;
  b.x = column + 0.5 - 0.36;
  b.y = game.world.topAt(column) - height - 0.01;
  b.vx = 0;
  b.vy = 0;
}

/** Open a shaft under the diver, so the tide fills it and the air bar shows. */
function diveShaft(game, column, depth) {
  const w = game.world;
  for (let dy = 0; dy < depth; dy += 1) {
    w.set(column, 28 + dy, AIR);
    w.set(column + 1, 28 + dy, AIR);
  }
  const b = game.player.body;
  b.x = column + 0.5 - 0.36;
  b.y = 28.3;
  b.vx = 0;
  b.vy = 0;
}

function collect(game, count, columns) {
  const w = game.world;
  const shells = w.state.shells.filter(([x]) => !columns || columns.includes(x));
  let taken = 0;
  for (const [x, y] of shells) {
    if (taken >= count) break;
    if (w.get(x, y) !== 6) continue;
    w.set(x, y, AIR);
    taken += 1;
  }
  game.run.shells = taken;
  game.run.bag = [8, 4, 3];
}

/** Set the game to a named scene and return where the pointer should rest. */
export function stageShot(name, game) {
  game.reset();
  const run = game.run;
  const w = game.world;

  if (name === 'start') {
    run.mode = MODE_TITLE;
    return { x: TILE * 32 + 10, y: TILE * 20 };
  }

  if (name === 'win') {
    run.mode = MODE_PLAY;
    run.tool = TOOL_MINE;
    advance(game, TIDE.cycle); // one full breath returns the tide to its high line
    collect(game, SHELL_GOAL);
    const top = w.state.surface[FLAG.column];
    for (let i = 1; i <= FLAG.goal; i += 1) w.set(FLAG.column, top - i, SAND);
    standAt(game, FLAG.column - 2);
    advance(game, 0.7);
    run.time = 128;
    run.mode = MODE_WON;
    run.score = run.shells * 100 + run.tower * 60 + 500;
    run.reason = 'Menara lima blok berdiri di bendera';
    game.follow(1);
    return { x: (FLAG.column + 0.5) * TILE - game.camera.x, y: (top - 3) * TILE - game.camera.y };
  }

  if (name === 'fail') {
    run.mode = MODE_PLAY;
    advance(game, TIDE.cycle); // high water, so the shaft and the diver are under it
    collect(game, 13);
    diveShaft(game, 31, 3);
    run.tool = TOOL_MINE;
    run.air = TIDE.drown - 0.2;
    run.shells = 13;
    run.score = 13 * 100 + 40;
    run.time = 96;
    run.mode = MODE_LOST;
    run.reason = 'Tenggelam: terlalu lama di bawah air';
    w.set(32, 27, AIR);
    w.set(31, 27, AIR);
    game.follow(1);
    return { x: 31.5 * TILE - game.camera.x, y: 29.5 * TILE - game.camera.y };
  }

  // play: high tide, wet floor, a diver deep in a shaft with the air bar running.
  run.mode = MODE_PLAY;
  advance(game, TIDE.cycle); // stay at high water; half a cycle would strand the scene at dead low
  collect(game, 7);
  diveShaft(game, 31, 2);
  run.tool = TOOL_MINE;
  run.slot = 0;
  run.bag = [4, 2, 1];
  run.air = 2.6;
  run.message = 'Batu basah: tambang 3x cepat';
  w.set(33, 25, AIR);
  w.set(34, 25, AIR);
  game.follow(1);
  return { x: 30.5 * TILE - game.camera.x, y: 30.5 * TILE - game.camera.y };
}
