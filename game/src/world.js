// The 64x64 block grid: land near row 24, a stepped tide basin across columns 24..40 whose floor is
// row 28, and 26 shells buried in the basin rock. Water is not stored in the grid: it is wherever an
// open basin cell lies below the tide line, so the sea drains and floods as the tide moves. A block
// below that line is wet, and wet rock mines three times faster.
import {
  AIR, BASIN, BEDROCK, BLOCKS, CORAL, GRASS, KELP, ROCK, SAND, SHELL, SHELLS, WATER, WORLD,
} from './config.js';

/** How deep the basin is at column x (0 at the rim, 4 at the floor). */
export function basinDepth(x) {
  if (x < BASIN.left || x > BASIN.right) return 0;
  return Math.min(4, Math.min(x - BASIN.left, BASIN.right - x));
}

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const surface = new Int16Array(w);
  const state = { cells, surface, shells: [], waterLine: 0 };

  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const index = (x, y) => y * w + x;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : BEDROCK);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;

  function generate() {
    cells.fill(AIR);
    state.shells.length = 0;
    for (let x = 0; x < w; x += 1) {
      // The land rolls by a row either way; the basin dips four rows lower.
      let top = WORLD.surface + Math.round((random() - 0.5) * 1.6);
      top = Math.max(WORLD.surface - 1, Math.min(WORLD.surface + 1, top));
      const depth = basinDepth(x);
      if (depth > 0) top = BASIN.rim + depth;
      surface[x] = top;
      for (let y = top; y < h; y += 1) {
        const below = y - top;
        let id = ROCK;
        if (depth === 0 && below === 0) id = GRASS;
        else if (depth === 0 && below <= 2) id = ROCK;
        else if (below === 0) id = ROCK;
        set(x, y, id);
      }
      set(x, h - 1, BEDROCK);
    }
    // Sand pockets in the land and under the basin floor.
    for (let pocket = 0; pocket < 14; pocket += 1) {
      const cx = Math.floor(random() * w);
      const cy = surface[cx] + 1 + Math.floor(random() * 7);
      for (let dy = 0; dy < 2; dy += 1) {
        for (let dx = -1; dx <= 2; dx += 1) {
          if (get(cx + dx, cy + dy) === ROCK) set(cx + dx, cy + dy, SAND);
        }
      }
    }
    // Coral on the basin walls, just under the rim.
    for (let x = BASIN.left + 1; x < BASIN.right; x += 1) {
      if (random() < 0.42) {
        const top = surface[x];
        set(x, top, CORAL);
        if (random() < 0.5 && get(x, top + 1) === ROCK) set(x, top + 1, CORAL);
      }
    }
    // Kelp standing in the shallows, and a few clumps on the open floor.
    for (let x = BASIN.left + 2; x < BASIN.right - 1; x += 1) {
      if (random() < 0.3) {
        const top = surface[x];
        if (get(x, top - 1) === AIR) set(x, top - 1, KELP);
      }
    }
    // 26 shells hidden in the basin rock, rows 28 to 33: reachable only by digging the floor.
    while (state.shells.length < SHELLS) {
      const x = BASIN.left + 1 + Math.floor(random() * (BASIN.right - BASIN.left - 1));
      const y = BASIN.floor + Math.floor(random() * 6);
      const id = get(x, y);
      if (id !== ROCK && id !== SAND) continue;
      set(x, y, SHELL);
      state.shells.push([x, y]);
    }
  }

  /** The water surface row for this frame, used by the wet test and the drawing. */
  function setWaterLine(line) {
    state.waterLine = line;
  }

  /** Whether the block at x,y lies below the tide line (its middle is under water). */
  function wet(x, y) {
    return y + 0.5 > state.waterLine;
  }

  /** Whether the open cell x,y is flooded: inside the pool's reach and below the tide line. */
  function flooded(x, y) {
    if (x < BASIN.left - 1 || x > BASIN.right + 1) return false;
    if (solid(x, y)) return false;
    return y + 0.5 > state.waterLine;
  }

  /** A shell stays disguised as rock until the dig around it opens a face. */
  function revealed(x, y) {
    if (get(x, y) !== SHELL) return false;
    return !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1);
  }

  /** Dig a block; returns its id, or AIR when it cannot be dug. Bedrock never breaks. */
  function dig(x, y) {
    const id = get(x, y);
    if (!inside(x, y) || id === AIR || id === BEDROCK) return AIR;
    set(x, y, AIR);
    return id;
  }

  /** Place a block in an empty or flooded cell; false when the cell is solid or outside. */
  function place(x, y, id) {
    if (!inside(x, y)) return false;
    const there = get(x, y);
    if (there !== AIR && there !== WATER) return false;
    set(x, y, id);
    return true;
  }

  /** The first solid cell of column x from the sky down. */
  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  generate();
  return {
    state, get, set, solid, wet, flooded, revealed, dig, place, topAt, generate, setWaterLine,
    width: w, height: h,
  };
}
