import type { Cell, GridSize } from './types';

export type CursorKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';

const STEP: Record<CursorKey, Cell> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function isCursorKey(key: string): key is CursorKey {
  return key in STEP;
}

/** Moves the keyboard cursor one cell, clamped to the grid. */
export function moveCursor(cell: Cell, key: CursorKey, size: GridSize): Cell {
  const [dx, dy] = STEP[key];
  const x = Math.min(size - 1, Math.max(0, cell[0] + dx));
  const y = Math.min(size - 1, Math.max(0, cell[1] + dy));
  return [x, y];
}
