import { GRID_SIZES, type Color, type GridSize, type PixelDocument } from '../editor/types';

/**
 * Share-link format, placed in the URL hash:
 *
 *   #v1.<size>.<colors>.<data>
 *
 * - `size`: 16, 32 or 64
 * - `colors`: comma-separated hex colors without `#`, in first-use order
 * - `data`: base64url of one byte per pixel; 0 = transparent, n = colors[n-1]
 *
 * At most 255 distinct colors can be shared; encodeDocument returns null beyond that.
 */

const VERSION = 'v1';
const MAX_COLORS = 255;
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

export function encodeDocument(doc: PixelDocument): string | null {
  const colors: Color[] = [];
  const indexByColor = new Map<Color, number>();
  const bytes = new Uint8Array(doc.pixels.length);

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
    bytes[i] = index;
  }

  const colorList = colors.map((c) => c.slice(1)).join(',');
  return [VERSION, doc.size, colorList, bytesToBase64Url(bytes)].join('.');
}

/** Returns null for anything that is not a well-formed, in-range encoding. */
export function decodeDocument(raw: string): PixelDocument | null {
  const parts = raw.replace(/^#/, '').split('.');
  if (parts.length !== 4) return null;
  const [version, sizeText, colorText, data] = parts;
  if (version !== VERSION) return null;

  const size = Number(sizeText);
  if (!(GRID_SIZES as readonly number[]).includes(size)) return null;

  const hexes = colorText === '' ? [] : colorText.split(',');
  if (hexes.length > MAX_COLORS || hexes.some((h) => !HEX6.test(h))) return null;
  const colors = hexes.map((h) => `#${h}`);

  const bytes = base64UrlToBytes(data);
  if (bytes === null || bytes.length !== size * size) return null;

  const pixels: (Color | null)[] = new Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    const index = bytes[i];
    if (index === 0) {
      pixels[i] = null;
    } else if (index <= colors.length) {
      pixels[i] = colors[index - 1];
    } else {
      return null;
    }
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
