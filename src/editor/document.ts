import type { GridSize, PixelDocument } from './types';

export function createBlankDocument(size: GridSize): PixelDocument {
  return { size, pixels: new Array<null>(size * size).fill(null) };
}

export function isInBounds(size: number, x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < size && y < size;
}
