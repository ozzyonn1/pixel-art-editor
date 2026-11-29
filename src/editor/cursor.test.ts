import { describe, expect, it } from 'vitest';
import { isCursorKey, moveCursor } from './cursor';

describe('moveCursor', () => {
  it('moves one cell in each arrow direction', () => {
    expect(moveCursor([5, 5], 'ArrowLeft', 16)).toEqual([4, 5]);
    expect(moveCursor([5, 5], 'ArrowRight', 16)).toEqual([6, 5]);
    expect(moveCursor([5, 5], 'ArrowUp', 16)).toEqual([5, 4]);
    expect(moveCursor([5, 5], 'ArrowDown', 16)).toEqual([5, 6]);
  });

  it('clamps at every edge of the grid', () => {
    expect(moveCursor([0, 0], 'ArrowLeft', 32)).toEqual([0, 0]);
    expect(moveCursor([0, 0], 'ArrowUp', 32)).toEqual([0, 0]);
    expect(moveCursor([15, 15], 'ArrowRight', 16)).toEqual([15, 15]);
    expect(moveCursor([63, 63], 'ArrowDown', 64)).toEqual([63, 63]);
  });

  it('recognizes only arrow keys as cursor keys', () => {
    expect(isCursorKey('ArrowUp')).toBe(true);
    expect(isCursorKey('Enter')).toBe(false);
    expect(isCursorKey('p')).toBe(false);
  });
});
