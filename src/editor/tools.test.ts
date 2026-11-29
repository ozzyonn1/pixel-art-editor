import { describe, expect, it } from 'vitest';
import { createBlankDocument } from './document';
import { applyTool, floodFill, lineCells } from './tools';
import type { Color, PixelDocument } from './types';

const RED = '#ff0000';
const BLUE = '#0000ff';

function fromRows(rows: string[]): PixelDocument {
  const size = rows.length as 16 | 32 | 64;
  const pixels = rows.flatMap((row) =>
    [...row].map((ch): Color | null => (ch === '.' ? null : ch === 'r' ? RED : BLUE)),
  );
  return { size, pixels };
}

describe('lineCells', () => {
  it('includes both endpoints of a horizontal line', () => {
    expect(lineCells([1, 2], [4, 2])).toEqual([
      [1, 2],
      [2, 2],
      [3, 2],
      [4, 2],
    ]);
  });

  it('draws a single cell when start equals end', () => {
    expect(lineCells([3, 3], [3, 3])).toEqual([[3, 3]]);
  });

  it('connects a diagonal without gaps', () => {
    const cells = lineCells([0, 0], [3, 3]);
    expect(cells).toEqual([
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
  });

  it('handles steep lines in reverse direction', () => {
    const cells = lineCells([2, 5], [0, 1]);
    expect(cells[0]).toEqual([2, 5]);
    expect(cells[cells.length - 1]).toEqual([0, 1]);
    // every step moves by at most one cell in each axis
    for (let i = 1; i < cells.length; i++) {
      expect(Math.abs(cells[i][0] - cells[i - 1][0])).toBeLessThanOrEqual(1);
      expect(Math.abs(cells[i][1] - cells[i - 1][1])).toBeLessThanOrEqual(1);
    }
  });
});

describe('floodFill edge cases', () => {
  it('fills the whole grid when it is uniform', () => {
    const filled = floodFill(createBlankDocument(16), [7, 7], RED);
    expect(filled.pixels.every((p) => p === RED)).toBe(true);
  });

  it('does not leak through diagonal gaps', () => {
    // Two wall cells touch only diagonally, so the empty cell at (0,0) is
    // enclosed on its 4-neighbor sides and must not leak through the corner.
    const doc = fromRows([
      '.r..............',
      'r...............',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ]);
    const filled = floodFill(doc, [0, 0], BLUE);
    expect(filled.pixels[0]).toBe(BLUE);
    expect(filled.pixels[1]).toBe(RED); // wall untouched
    expect(filled.pixels[1 * 16 + 1]).toBeNull(); // diagonal cell not reached
    expect(filled.pixels[15 * 16 + 15]).toBeNull(); // far side untouched
  });

  it('returns the same document when the target color already matches', () => {
    const doc = createBlankDocument(16);
    expect(floodFill(doc, [0, 0], RED)).not.toBe(doc);
    const painted = floodFill(doc, [0, 0], RED);
    expect(floodFill(painted, [3, 3], RED)).toBe(painted);
  });

  it('ignores clicks outside the grid', () => {
    const doc = createBlankDocument(16);
    expect(floodFill(doc, [16, 0], RED)).toBe(doc);
    expect(floodFill(doc, [-1, 0], RED)).toBe(doc);
  });
});

describe('applyTool', () => {
  it('returns the same document when a pencil stroke changes nothing', () => {
    const doc = applyTool(createBlankDocument(16), 'pencil', [[2, 2]], RED);
    expect(applyTool(doc, 'pencil', [[2, 2]], RED)).toBe(doc);
  });

  it('erases only the touched cells', () => {
    const painted = applyTool(
      createBlankDocument(16),
      'pencil',
      [
        [1, 1],
        [2, 2],
      ],
      RED,
    );
    const erased = applyTool(painted, 'eraser', [[1, 1]], RED);
    expect(erased.pixels[1 * 16 + 1]).toBeNull();
    expect(erased.pixels[2 * 16 + 2]).toBe(RED);
  });

  it('fill uses only the first cell of the gesture', () => {
    const doc = applyTool(
      createBlankDocument(16),
      'fill',
      [
        [0, 0],
        [15, 15],
      ],
      BLUE,
    );
    expect(doc.pixels.every((p) => p === BLUE)).toBe(true);
  });
});
