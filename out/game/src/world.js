// The block grid and the rules for reading and changing it. Water is never a stored tile: a cell is
// underwater when it is open, inside the basin's reach and below the current tide line. So the sea can
// drain and flood without touching the grid, and any block below that line counts as wet.
import {
  AIR, BASIN, BEDROCK, BLOCKS, CORAL, GRASS, KELP, ROCK, SAND, SHELL, SHELLS, WATER, WORLD,
} from './config.js';

/** Basin wall height at column x: 0 on flat land, rising to 4 at the deepest row. */
export function basinDepth(x) {
  if (x < BASIN.left || x > BASIN.right) return 0;
  return Math.min(4, Math.min(x - BASIN.left, BASIN.right - x));
}

export function createWorld(random) {
  const width = WORLD.width;
  const height = WORLD.height;
  const cells = new Uint8Array(width * height);
  const surface = new Int16Array(width);
  const state = { cells, surface, shells: [], waterLine: 0 };

  const inBounds = (x, y) => x >= 0 && y >= 0 && x < width && y < height;
  const at = (x, y) => y * width + x;

  function get(x, y) {
    return inBounds(x, y) ? cells[at(x, y)] : BEDROCK;
  }

  function set(x, y, id) {
    if (inBounds(x, y)) cells[at(x, y)] = id;
  }

  function solid(x, y) {
    return BLOCKS[get(x, y)].solid;
  }

  // Fill one column from its surface down to bedrock. `depth` is the basin wall height there.
  function shapeColumn(x, top, depth) {
    surface[x] = top;
    for (let y = top; y < height; y += 1) {
      const layer = y - top;
      let id = ROCK;
      if (depth === 0 && layer === 0) id = GRASS;
      set(x, y, id);
    }
    set(x, height - 1, BEDROCK);
  }

  function pocketOfSand() {
    for (let pocket = 0; pocket < 14; pocket += 1) {
      const cx = Math.floor(random() * width);
      const cy = surface[cx] + 1 + Math.floor(random() * 7);
      for (let dy = 0; dy < 2; dy += 1) {
        for (let dx = -1; dx <= 2; dx += 1) {
          if (get(cx + dx, cy + dy) === ROCK) set(cx + dx, cy + dy, SAND);
        }
      }
    }
  }

  function coralOnTheRim() {
    for (let x = BASIN.left + 1; x < BASIN.right; x += 1) {
      if (random() >= 0.42) continue;
      const top = surface[x];
      set(x, top, CORAL);
      if (random() < 0.5 && get(x, top + 1) === ROCK) set(x, top + 1, CORAL);
    }
  }

  function kelpInTheShallows() {
    for (let x = BASIN.left + 2; x < BASIN.right - 1; x += 1) {
      if (random() >= 0.3) continue;
      const top = surface[x];
      if (get(x, top - 1) === AIR) set(x, top - 1, KELP);
    }
  }

  function hideShells() {
    while (state.shells.length < SHELLS) {
      const x = BASIN.left + 1 + Math.floor(random() * (BASIN.right - BASIN.left - 1));
      const y = BASIN.floor + Math.floor(random() * 6);
      const id = get(x, y);
      if (id !== ROCK && id !== SAND) continue;
      set(x, y, SHELL);
      state.shells.push([x, y]);
    }
  }

  function generate() {
    cells.fill(AIR);
    state.shells.length = 0;
    for (let x = 0; x < width; x += 1) {
      // The open land rolls by up to a row; the basin steps down toward its floor.
      const jitter = Math.round((random() - 0.5) * 1.6);
      let top = Math.max(WORLD.surface - 1, Math.min(WORLD.surface + 1, WORLD.surface + jitter));
      const depth = basinDepth(x);
      if (depth > 0) top = BASIN.rim + depth;
      shapeColumn(x, top, depth);
    }
    pocketOfSand();
    coralOnTheRim();
    kelpInTheShallows();
    hideShells();
  }

  /** Publish the tide's water row for this frame; the wet tests and the drawing read it. */
  function setWaterLine(line) {
    state.waterLine = line;
  }

  /** A block is wet when its middle sits under the water surface. */
  function wet(x, y) {
    return y + 0.5 > state.waterLine;
  }

  /** An open cell is flooded when it is near the basin and under the water line. */
  function flooded(x, y) {
    if (x < BASIN.left - 1 || x > BASIN.right + 1) return false;
    if (solid(x, y)) return false;
    return y + 0.5 > state.waterLine;
  }

  /** A buried shell only looks like a shell once a neighbouring face has been opened. */
  function revealed(x, y) {
    if (get(x, y) !== SHELL) return false;
    return !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1);
  }

  /** Remove one block and report what it was; AIR means the swing changed nothing. */
  function dig(x, y) {
    const id = get(x, y);
    if (!inBounds(x, y) || id === AIR || id === BEDROCK) return AIR;
    set(x, y, AIR);
    return id;
  }

  /** Put a block into an empty or flooded cell; false when the cell is already solid or outside. */
  function place(x, y, id) {
    if (!inBounds(x, y)) return false;
    const current = get(x, y);
    if (current !== AIR && current !== WATER) return false;
    set(x, y, id);
    return true;
  }

  /** The first solid row when looking down column x from the sky. */
  function topAt(x) {
    for (let y = 0; y < height; y += 1) if (solid(x, y)) return y;
    return height - 1;
  }

  generate();

  return {
    state, get, set, solid, wet, flooded, revealed, dig, place, topAt, generate, setWaterLine,
    width, height,
  };
}
