// Every tuning number of TIDEPOOL: the world's grid, the tide, the blocks, the body and the goals.
// One tile is one block; rows grow downward, so row 34 is deeper than row 24.

/** Fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface in pixels; index.html scales it to the window with object-fit: contain. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 40;
/** 64x64 blocks. The basin runs across columns 24..40, the land surface sits near row 24. */
export const WORLD = { width: 64, height: 64, surface: 24 };
/** The central tide pool. */
export const BASIN = { left: 24, right: 40, floor: 28, rim: 24 };
/** The tide: a 45 s breath between row 34 (low) and row 26.5 (high), and 8 s of air. */
export const TIDE = { cycle: 45, low: 34, high: 26.5, drown: 8 };
/** Shells hidden in the basin rock, and how many fill the quota. */
export const SHELLS = 26;
export const SHELL_GOAL = 20;
/** The tower: an empty flag column, and the blocks stacked there to win. */
export const FLAG = { column: 48, height: 4, goal: 5 };
/** Mine/place reach, in tiles, from the middle of the body. */
export const REACH = 5.5;
/** Percussion of a strike while the mouse or finger is held, in seconds. */
export const STRIKE_EVERY = 0.16;

export const AIR = 0;
export const GRASS = 1;
export const ROCK = 2;
export const SAND = 3;
export const CORAL = 4;
export const KELP = 5;
export const SHELL = 6;
export const WATER = 7;
export const BEDROCK = 8;

/** Every block kind: its name, colour, whether it is solid, how many strikes it takes, and what it drops. */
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

/** The three inventory slots, in hotbar order (keys 1 to 3). */
export const INVENTORY = [
  { id: SAND, name: 'Pasir' },
  { id: CORAL, name: 'Karang' },
  { id: KELP, name: 'Rumput laut' },
];

/** What the run starts with, so a tower is possible before any sand is mined. */
export const START_BAG = [6, 3, 2];

export const PLAYER = { width: 0.72, height: 1.66, speed: 5.4, swim: 3.4, jump: 11.2, gravity: 30 };
