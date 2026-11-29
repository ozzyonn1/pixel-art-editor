import { isInBounds } from './document';
import type { Cell, Color, PixelDocument, Tool } from './types';

/**
 * Pure tool functions. Each returns the same document object when nothing
 * changed, which lets the history layer detect no-op strokes cheaply.
 */

function writeCells(doc: PixelDocument, cells: readonly Cell[], value: Color | null): PixelDocument {
  let pixels: (Color | null)[] | null = null;
  for (const [x, y] of cells) {
    if (!isInBounds(doc.size, x, y)) continue;
    const i = y * doc.size + x;
    if ((pixels ?? doc.pixels)[i] === value) continue;
    pixels ??= doc.pixels.slice();
    pixels[i] = value;
  }
  return pixels ? { size: doc.size, pixels } : doc;
}

export function floodFill(doc: PixelDocument, [x, y]: Cell, color: Color): PixelDocument {
  if (!isInBounds(doc.size, x, y)) return doc;
  const size = doc.size;
  const start = y * size + x;
  const target = doc.pixels[start];
  if (target === color) return doc;

  const pixels = doc.pixels.slice();
  const stack: number[] = [start];
  while (stack.length > 0) {
    const i = stack.pop() as number;
    if (pixels[i] !== target) continue;
    pixels[i] = color;
    const px = i % size;
    const py = (i - px) / size;
    if (px > 0) stack.push(i - 1);
    if (px < size - 1) stack.push(i + 1);
    if (py > 0) stack.push(i - size);
    if (py < size - 1) stack.push(i + size);
  }
  return { size, pixels };
}

/** Applies a tool to the cells touched by one pointer event (or one stroke segment). */
export function applyTool(
  doc: PixelDocument,
  tool: Tool,
  cells: readonly Cell[],
  color: Color,
): PixelDocument {
  switch (tool) {
    case 'pencil':
      return writeCells(doc, cells, color);
    case 'eraser':
      return writeCells(doc, cells, null);
    case 'fill':
      return cells.length > 0 ? floodFill(doc, cells[0], color) : doc;
  }
}

/** Bresenham line, both endpoints included. Keeps strokes gap-free on fast pointer moves. */
export function lineCells(from: Cell, to: Cell): Cell[] {
  let [x0, y0] = from;
  const [x1, y1] = to;
  const dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  const cells: Cell[] = [];
  for (;;) {
    cells.push([x0, y0]);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
  return cells;
}
