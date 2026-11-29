/** Supported square grid sizes. */
export const GRID_SIZES = [16, 32, 64] as const;
export type GridSize = (typeof GRID_SIZES)[number];

/** Colors are normalized to lowercase `#rrggbb`. */
export type Color = string;

/** `null` means a transparent pixel. */
export type Pixels = readonly (Color | null)[];

export interface PixelDocument {
  readonly size: GridSize;
  readonly pixels: Pixels;
}

export type Tool = 'pencil' | 'eraser' | 'fill';

/** A grid coordinate as [x, y], origin at the top-left. */
export type Cell = readonly [number, number];
