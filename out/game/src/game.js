// A run's rules, all in one place. Strikes chip blocks away: wet rock takes a third of the work and
// low tide doubles it, so timing your dig matters. Blocks can only be placed while the sea drains.
// Twenty shells open the tower objective at column 48; eight seconds underwater end the run.
import {
  AIR, BASIN, BEDROCK, BLOCKS, CORAL, FLAG, GRASS, INVENTORY, KELP, REACH, SAND, SHELL,
  SHELL_GOAL, START_BAG, STEP, STRIKE_EVERY, TILE, TIDE, VIEW,
} from './config.js';
import { PHASE_PASANG, createTide } from './tide.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { initAudio, setTide, sfx } from './audio.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export const TOOL_MINE = 'mine';
export const TOOL_BUILD = 'build';

const MSG_START = 'Kumpulkan 20 kerang di cekungan';
const MSG_TOWER = 'Kerang cukup! Bangun menara 5 blok di bendera (kolom 48)';

export function createGame(random) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const tide = createTide();
  const camera = { x: 0, y: 0 };
  const strikes = new Map();
  const run = {
    mode: MODE_TITLE,
    tool: TOOL_MINE,
    time: 0,
    shells: 0,
    tower: 0,
    placed: 0,
    dug: 0,
    slot: 0,
    bag: START_BAG.slice(),
    air: 0,
    mineClock: 0,
    message: '',
    reason: '',
    score: 0,
    splashClock: 0,
    wetFlash: 0,
  };

  const flagGround = () => world.state.surface[FLAG.column];

  function reset() {
    world.generate();
    world.setWaterLine(TIDE.high);
    tide.reset();
    player.spawn(20);
    strikes.clear();
    Object.assign(run, {
      tool: TOOL_MINE,
      time: 0,
      shells: 0,
      tower: 0,
      placed: 0,
      dug: 0,
      slot: 0,
      bag: START_BAG.slice(),
      air: 0,
      mineClock: 0,
      message: MSG_START,
      reason: '',
      score: 0,
      splashClock: 0,
      wetFlash: 0,
    });
    camera.x = 0;
    camera.y = 0;
    follow(1);
  }

  // Ease the camera toward the diver, then keep it inside the map.
  function follow(rate) {
    const c = player.center();
    const targetX = c.x * TILE - VIEW.width / 2;
    const targetY = c.y * TILE - VIEW.height / 2;
    camera.x += (targetX - camera.x) * rate;
    camera.y += (targetY - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  /** Strikes needed for this cell right now: one third when wet, doubled at low tide. */
  function strikesFor(x, y) {
    const base = BLOCKS[world.get(x, y)].strikes || 1;
    let need = world.wet(x, y) ? Math.max(1, Math.ceil(base / 3)) : base;
    if (tide.state.phase !== PHASE_PASANG) need *= 2;
    return need;
  }

  /** Put a dug block into the right counter, or count a shell toward the goal. */
  function deposit(id) {
    if (id === SAND) run.bag[0] += 1;
    else if (id === CORAL) run.bag[1] += 1;
    else if (id === KELP) run.bag[2] += 1;
    else if (id === SHELL) {
      run.shells += 1;
      sfx('shell');
      run.message = run.shells >= SHELL_GOAL ? MSG_TOWER : `Kerang ${run.shells} / ${SHELL_GOAL}`;
    }
  }

  function breakAt(x, y) {
    const id = world.dig(x, y);
    if (id === AIR) return false;
    run.dug += 1;
    deposit(id);
    strikes.delete(`${x},${y}`);
    sfx('break');
    return true;
  }

  /** One swing at a cell if it is in reach and breakable. */
  function strike(x, y) {
    if (!player.reaches(x, y)) return false;
    const id = world.get(x, y);
    if (id === AIR || id === BEDROCK) return false;
    const key = `${x},${y}`;
    const remaining = (strikes.get(key) ?? strikesFor(x, y)) - 1;
    run.wetFlash = world.wet(x, y) ? 0.25 : 0;
    if (remaining > 0) {
      strikes.set(key, remaining);
      sfx('dig');
      return true;
    }
    return breakAt(x, y);
  }

  function placeAt(x, y) {
    if (tide.state.phase === PHASE_PASANG) {
      run.message = 'Air pasang: tunggu surut untuk menaruh blok';
      return false;
    }
    const item = INVENTORY[run.slot];
    if (run.bag[run.slot] <= 0) {
      run.message = `${item.name} habis — tambang lebih banyak`;
      return false;
    }
    if (!player.reaches(x, y) || player.overlaps(x, y)) return false;
    if (!world.place(x, y, item.id)) return false;
    run.bag[run.slot] -= 1;
    run.placed += 1;
    sfx('place');
    return true;
  }

  /** Count the solid blocks above the flag's ground: that stack is the tower. */
  function countTower() {
    let n = 0;
    const top = flagGround();
    for (let y = 0; y < top; y += 1) if (world.solid(FLAG.column, y)) n += 1;
    run.tower = n;
  }

  function score() {
    const points = run.shells * 100 + run.tower * 60 + Math.floor(run.time * 2);
    return points + (run.mode === MODE_WON ? 500 : 0);
  }

  function updateAir(dt) {
    if (player.submerged()) {
      run.air += dt;
      if (run.air > TIDE.drown) {
        run.mode = MODE_LOST;
        run.reason = 'Tenggelam: terlalu lama di bawah air';
        sfx('drown');
      } else if (run.air > TIDE.drown * 0.55) {
        const left = Math.max(0, TIDE.drown - run.air).toFixed(1);
        run.message = `Naik ke permukaan! ${left} dtk`;
      }
    } else {
      run.air = Math.max(0, run.air - dt * 1.6);
    }
  }

  function checkWin() {
    if (run.shells < SHELL_GOAL || run.tower < FLAG.goal) return;
    run.mode = MODE_WON;
    run.score = score();
    run.reason = 'Menara berdiri dan kerang terkumpul';
    sfx('win');
  }

  /**
   * One fixed step. `intent` holds this frame's controls: movement, held jump, queued toggles and
   * slot picks, the pointed-at cell, and whether a click or a held pointer is mining.
   */
  function step(dt, intent) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    tide.update(dt);
    world.setWaterLine(tide.state.line);
    setTide(tide.fill());
    if (run.wetFlash > 0) run.wetFlash = Math.max(0, run.wetFlash - dt);

    player.update(dt, intent.move, intent.jump);
    updateAir(dt);

    if (intent.slot >= 0) run.slot = intent.slot;
    if (intent.toggle) {
      run.tool = run.tool === TOOL_MINE ? TOOL_BUILD : TOOL_MINE;
      run.message = run.tool === TOOL_MINE ? 'Mode TAMBANG' : 'Mode BANGUN';
    }
    if (intent.slotPick >= 0) {
      run.slot = intent.slotPick;
      run.tool = TOOL_BUILD;
    }

    if (intent.click > 0) {
      if (run.tool === TOOL_MINE) strike(intent.cell.x, intent.cell.y);
      else placeAt(intent.cell.x, intent.cell.y);
      run.mineClock = STRIKE_EVERY;
    }
    if (intent.digHeld && run.tool === TOOL_MINE) {
      run.mineClock -= dt;
      if (run.mineClock <= 0) {
        run.mineClock = STRIKE_EVERY;
        strike(intent.cell.x, intent.cell.y);
      }
    } else {
      run.mineClock = Math.min(run.mineClock, 0);
    }

    countTower();
    follow(0.14);
    checkWin();
    if (run.mode === MODE_PLAY) run.score = score();
  }

  reset();

  return {
    world, player, tide, run, camera, reset, step, follow, cellAt, strike, placeAt, countTower,
    strikes, strikeNeed: strikesFor, inventorySlot: (i) => INVENTORY[i], score,
    blockName: (id) => BLOCKS[id].name,
  };
}
