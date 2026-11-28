// TIDEPOOL's tuning sheet. One number lives here once, and every module reads it from here.
// Tile coordinates: x runs left to right, y runs down, so a bigger row number is deeper water.

/** The simulation advances in this fixed slice of time, in seconds. */
export const STEP = 1 / 60;

/** Canvas resolution in pixels; the page stretches it to fit the window. */
export const VIEW = { width: 1280, height: 720 };

/** Pixels per block on screen. */
export const TILE = 40;

/** The whole pool is 64 by 64 blocks, with the normal ground around row 24. */
export const WORLD = { width: 64, height: 64, surface: 24 };

/** The hollow centre of the map: columns 24..40, rim at row 24, floor at row 28. */
export const BASIN = { left: 24, right: 40, rim: 24, floor: 28 };

/** One tide breath lasts 45 s, between row 34 at dead low and row 26.5 at high. */
export const TIDE = { cycle: 45, low: 34, high: 26.5, drown: 8 };

/** Shells buried in the basin rock, and how many of them finish the first objective. */
export const SHELLS = 26;
export const SHELL_GOAL = 20;

/** The flag stands on column 48; five blocks stacked above its ground win the run. */
export const FLAG = { column: 48, height: 4, goal: 5 };

/** How far the diver can reach from the centre of the body, in tiles. */
export const REACH = 5.5;

/** Seconds between two automatic strikes while the mouse button stays down. */
export const STRIKE_EVERY = 0.16;

// Block ids. AIR and WATER are passable; everything else blocks the diver.
export const AIR = 0;
export const GRASS = 1;
export const ROCK = 2;
export const SAND = 3;
export const CORAL = 4;
export const KELP = 5;
export const SHELL = 6;
export const WATER = 7;
export const BEDROCK = 8;

// One row per block kind. `wet` is the darker face shown below the water line, `strikes` is how many
// hits it takes at low tide on dry land, and `drop` is the inventory item it leaves behind.
export const BLOCKS = [
  { name: 'Air', color: null, solid: false, strikes: 0, drop: null },
  { name: 'Rumput', color: '#4c8f4e', wet: '#39703c', solid: true, strikes: 2, drop: null },
  { name: 'Batu', color: '#6d7484', wet: '#4c5364', solid: true, strikes: 3, drop: null },
  { name: 'Pasir', color: '#e6cd86', wet: '#b8a260', solid: true, strikes: 2, drop: SAND },
  { name: 'Karang', color: '#ff7a6b', wet: '#c05148', solid: true, strikes: 2, drop: CORAL },
  { name: 'Rumput laut', color: '#3faf72', wet: '#2a7c50', solid: true, strikes: 1, drop: KELP },
  { name: 'Kerang', color: '#ffe6b8', wet: '#c9a97b', solid: true, strikes: 3, drop: SHELL },
  { name: 'Air', color: null, solid: false, strikes: 0, drop: null },
  { name: 'Batu dasar', color: '#2b303c', solid: true, strikes: 99, drop: null },
];

// The three hotbar slots, in key order: 1 sand, 2 coral, 3 kelp.
export const INVENTORY = [
  { id: SAND, name: 'Pasir' },
  { id: CORAL, name: 'Karang' },
  { id: KELP, name: 'Rumput laut' },
];

/** Starting stock per slot, enough for a short tower before any digging. */
export const START_BAG = [6, 3, 2];

/** Body size in tiles and the movement numbers the diver uses on land and in water. */
export const PLAYER = { width: 0.72, height: 1.66, speed: 5.4, swim: 3.4, jump: 11.2, gravity: 30 };
