// The tide: one 45 s breath of the sea. It starts at high water and drains to row 34 (SURUT), then
// floods back to row 26.5 (PASANG). `line` is the water surface row; everything below it is wet.
import { TIDE } from './config.js';

export const PHASE_PASANG = 'pasang';
export const PHASE_SURUT = 'surut';

export function createTide() {
  const state = {
    time: TIDE.cycle / 2,
    // 0.5 is high water heading out, so a run opens in SURUT with time to build.
    t: 0.5,
    line: TIDE.high,
    phase: PHASE_SURUT,
  };
  const mid = (TIDE.high + TIDE.low) / 2;
  const amp = (TIDE.low - TIDE.high) / 2;

  function update(dt) {
    state.time += dt;
    state.t = (state.time / TIDE.cycle) % 1;
    state.line = mid + amp * Math.cos(state.t * Math.PI * 2);
    state.phase = state.t < 0.5 ? PHASE_PASANG : PHASE_SURUT;
  }

  /** How far through the current phase, 0 to 1. */
  function phaseProgress() {
    return state.t < 0.5 ? state.t / 0.5 : (state.t - 0.5) / 0.5;
  }

  /** Seconds left in the current phase. */
  function phaseLeft() {
    return (1 - phaseProgress()) * (TIDE.cycle / 2);
  }

  /** How full the basin is: 0 at low water, 1 at high water. */
  function fill() {
    return (TIDE.low - state.line) / (TIDE.low - TIDE.high);
  }

  function reset() {
    state.time = TIDE.cycle / 2;
    state.t = 0.5;
    state.line = TIDE.high;
    state.phase = PHASE_SURUT;
  }

  return { state, update, phaseProgress, phaseLeft, fill, reset };
}
