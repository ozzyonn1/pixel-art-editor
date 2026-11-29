/** Grid sizes the API accepts. The frontend offers the same three. */
export const GRID_SIZES = [16, 32, 64] as const;
export type GridSize = (typeof GRID_SIZES)[number];

/** Palette index 0 is transparent; palette entries start at index 1, so at most 255 colors. */
export const MAX_PALETTE_COLORS = 255;

const BASE64URL = /^[A-Za-z0-9_-]*$/;

/**
 * Pixel data is base64url of one byte per cell, row-major:
 * 0 = transparent, n = palette[n - 1].
 *
 * Decodes only canonical base64url, so the same bytes cannot be sent in two spellings.
 * Returns null when the text is not canonical base64url.
 */
export function decodePixelData(data: string): Buffer | null {
  if (!BASE64URL.test(data)) return null;
  const bytes = Buffer.from(data, 'base64url');
  return bytes.toString('base64url') === data ? bytes : null;
}

/**
 * Checks that pixel data matches the grid and palette.
 * Returns an error message, or null when the data is valid.
 */
export function pixelDataError(
  data: string,
  width: number,
  height: number,
  paletteLength: number,
): string | null {
  const bytes = decodePixelData(data);
  if (bytes === null) return 'pixels must be canonical base64url';
  const expected = width * height;
  if (bytes.length !== expected) {
    return `pixels must decode to ${expected} bytes for a ${width}x${height} grid, got ${bytes.length}`;
  }
  for (const index of bytes) {
    if (index > paletteLength) {
      return `pixels reference palette index ${index}, but the palette has ${paletteLength} colors`;
    }
  }
  return null;
}
