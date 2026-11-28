// The breathing sea. One 45-second cycle starts at high water, drains to row 34, and returns to row
// 26.5. `state.line` is the water surface row; everything below it is wet.
import { TIDE } from './config.js';

export const PHASE_PASANG = 'pasang';
export const PHASE_SURUT = 'surut';

export function createTide() {
  const mid = (TIDE.high + TIDE.low) / 2;
  const swing = (TIDE.low - TIDE.high) / 2;
  const state = { time: TIDE.cycle / 2, t: 0.5, line: TIDE.high, phase: PHASE_SURUT };

  function update(dt) {
    state.time += dt;
    state.t = (state.time / TIDE.cycle) % 1;
    state.line = mid + swing * Math.cos(state.t * Math.PI * 2);
    state.phase = state.t < 0.5 ? PHASE_PASANG : PHASE_SURUT;
  }

  /** 0 at the start of the current half-cycle, 1 at its end. */
  function phaseProgress() {
    return state.t < 0.5 ? state.t * 2 : (state.t - 0.5) * 2;
  }

  /** Seconds remaining before the tide turns. */
  function phaseLeft() {
    return (1 - phaseProgress()) * (TIDE.cycle / 2);
  }

  /** 0 at dead low, 1 at high water. */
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
