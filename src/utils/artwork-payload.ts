import { GRID_SIZES, type Color, type GridSize, type PixelDocument } from '../editor/types';
import { base64UrlToBytes, bytesToBase64Url, indexPixels } from './encoding';

/**
 * The JSON body the API stores: one byte per cell (base64url), as described in the
 * API's pixel-data.ts. Different from the URL-hash format, which is run-length encoded.
 */
export interface ArtworkPayload {
  width: GridSize;
  height: GridSize;
  palette: Color[];
  pixels: string;
}

const MAX_COLORS = 255;

export function toArtworkPayload(doc: PixelDocument): ArtworkPayload | null {
  const indexed = indexPixels(doc);
  if (indexed === null) return null;
  return {
    width: doc.size,
    height: doc.size,
    palette: indexed.colors,
    pixels: bytesToBase64Url(indexed.indices),
  };
}

/** Rebuilds a document from an API payload. Returns null if the payload does not fit together. */
export function fromArtworkPayload(payload: ArtworkPayload): PixelDocument | null {
  if (payload.width !== payload.height) return null;
  if (!(GRID_SIZES as readonly number[]).includes(payload.width)) return null;
  if (payload.palette.length > MAX_COLORS) return null;

  const bytes = base64UrlToBytes(payload.pixels);
  if (bytes === null || bytes.length !== payload.width * payload.height) return null;

  const pixels: (Color | null)[] = [];
  for (const index of bytes) {
    if (index === 0) {
      pixels.push(null);
    } else if (index <= payload.palette.length) {
      pixels.push(payload.palette[index - 1].toLowerCase());
    } else {
      return null;
    }
  }
  return { size: payload.width, pixels };
}
