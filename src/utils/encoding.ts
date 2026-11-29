import { GRID_SIZES, type Color, type GridSize, type PixelDocument } from '../editor/types';

/**
 * Share-link format, placed in the URL hash:
 *
 *   #v2.<size>.<colors>.<data>
 *
 * - `size`: 16, 32 or 64
 * - `colors`: comma-separated hex colors without `#`, in first-use order
 * - `data`: base64url of run-length pairs `[count, index]`, where `count` is 1..255
 *   and `index` is 0 for transparent or n for colors[n-1]. Runs cover the grid in
 *   row-major order, so a blank grid is a single short run.
 *
 * Legacy `v1` links (one byte per pixel, same color list) are still decoded.
 * At most 255 distinct colors can be shared; encodeDocument returns null beyond that.
 */

const VERSION = 'v2';
const LEGACY_VERSION = 'v1';
const MAX_COLORS = 255;
const MAX_RUN = 255;
const HEX6 = /^[0-9a-f]{6}$/;
const BASE64URL = /^[A-Za-z0-9_-]*$/;

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlToBytes(text: string): Uint8Array | null {
  if (!BASE64URL.test(text)) return null;
  let base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) base64 += '=';
  let binary: string;
  try {
    binary = atob(base64);
  } catch {
    return null;
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Maps every cell to a palette index: 0 = transparent, n = colors[n - 1].
 * Colors are listed in first-use order. Returns null when there are more than 255 colors.
 */
export function indexPixels(doc: PixelDocument): { colors: Color[]; indices: Uint8Array } | null {
  const colors: Color[] = [];
  const indexByColor = new Map<Color, number>();
  const indices = new Uint8Array(doc.pixels.length);

  for (let i = 0; i < doc.pixels.length; i++) {
    const raw = doc.pixels[i];
    if (raw === null) continue;
    const color = raw.toLowerCase();
    let index = indexByColor.get(color);
    if (index === undefined) {
      if (colors.length >= MAX_COLORS) return null;
      colors.push(color);
      index = colors.length;
      indexByColor.set(color, index);
    }
    indices[i] = index;
  }
  return { colors, indices };
}

export function encodeDocument(doc: PixelDocument): string | null {
  const indexed = indexPixels(doc);
  if (indexed === null) return null;
  const { colors, indices } = indexed;

  // Run-length encode: [count, index] pairs, each count at most MAX_RUN.
  const runs: number[] = [];
  let runIndex = -1;
  let runCount = 0;
  for (const index of indices) {
    if (index === runIndex && runCount < MAX_RUN) {
      runCount++;
      continue;
    }
    if (runCount > 0) runs.push(runCount, runIndex);
    runIndex = index;
    runCount = 1;
  }
  if (runCount > 0) runs.push(runCount, runIndex);

  const colorList = colors.map((c) => c.slice(1)).join(',');
  return [VERSION, doc.size, colorList, bytesToBase64Url(Uint8Array.from(runs))].join('.');
}

/** Returns null for anything that is not a well-formed, in-range encoding. */
export function decodeDocument(raw: string): PixelDocument | null {
  const parts = raw.replace(/^#/, '').split('.');
  if (parts.length !== 4) return null;
  const [version, sizeText, colorText, data] = parts;
  if (version !== VERSION && version !== LEGACY_VERSION) return null;

  const size = Number(sizeText);
  if (!(GRID_SIZES as readonly number[]).includes(size)) return null;

  const hexes = colorText === '' ? [] : colorText.split(',');
  if (hexes.length > MAX_COLORS || hexes.some((h) => !HEX6.test(h))) return null;
  const colors = hexes.map((h) => `#${h}`);

  const bytes = base64UrlToBytes(data);
  if (bytes === null) return null;

  const total = size * size;
  const pixels: (Color | null)[] = [];
  const pushIndex = (index: number): boolean => {
    if (index > colors.length) return false;
    pixels.push(index === 0 ? null : colors[index - 1]);
    return true;
  };

  if (version === LEGACY_VERSION) {
    if (bytes.length !== total) return null;
    for (const index of bytes) if (!pushIndex(index)) return null;
  } else {
    if (bytes.length % 2 !== 0) return null;
    for (let r = 0; r < bytes.length; r += 2) {
      const count = bytes[r];
      const index = bytes[r + 1];
      if (count === 0 || pixels.length + count > total || !(index <= colors.length)) return null;
      const color = index === 0 ? null : colors[index - 1];
      for (let k = 0; k < count; k++) pixels.push(color);
    }
    if (pixels.length !== total) return null;
  }

  return { size: size as GridSize, pixels };
}

/** Reads the artwork from a location hash; returns null when absent or invalid. */
export function readDocumentFromHash(hash: string): PixelDocument | null {
  if (hash.replace(/^#/, '') === '') return null;
  return decodeDocument(hash);
}

/** Full share URL for the current page, or null if the artwork cannot be encoded. */
export function buildShareUrl(doc: PixelDocument, href: string): string | null {
  const encoded = encodeDocument(doc);
  if (encoded === null) return null;
  const url = new URL(href);
  url.hash = encoded;
  return url.toString();
}
