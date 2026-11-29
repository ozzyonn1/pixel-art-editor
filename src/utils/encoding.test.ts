import { describe, expect, it } from 'vitest';
import { createBlankDocument } from '../editor/document';
import type { Color, GridSize, PixelDocument } from '../editor/types';
import {
  base64UrlToBytes,
  buildShareUrl,
  bytesToBase64Url,
  decodeDocument,
  encodeDocument,
  readDocumentFromHash,
} from './encoding';

function makeDoc(size: GridSize, paint: (x: number, y: number) => Color | null): PixelDocument {
  const pixels: (Color | null)[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) pixels.push(paint(x, y));
  }
  return { size, pixels };
}

describe('base64url', () => {
  it('round-trips arbitrary bytes', () => {
    const bytes = Uint8Array.from({ length: 300 }, (_, i) => (i * 37) % 256);
    const text = bytesToBase64Url(bytes);
    expect(text).not.toMatch(/[+/=]/);
    expect(base64UrlToBytes(text)).toEqual(bytes);
  });

  it('rejects characters outside the base64url alphabet', () => {
    expect(base64UrlToBytes('ab+c')).toBeNull();
    expect(base64UrlToBytes('a b')).toBeNull();
  });
});

describe('URL hash encoding round-trip', () => {
  it.each<GridSize>([16, 32, 64])('round-trips an empty %i grid', (size) => {
    const doc = createBlankDocument(size);
    expect(decodeDocument(encodeDocument(doc)!)).toEqual(doc);
  });

  it('round-trips a multi-color drawing exactly', () => {
    const doc = makeDoc(32, (x, y) => {
      if ((x + y) % 3 === 0) return null;
      return x < 16 ? '#ff004d' : y < 8 ? '#29adff' : '#00e436';
    });
    const encoded = encodeDocument(doc)!;
    expect(decodeDocument(encoded)).toEqual(doc);
  });

  it('round-trips a full 64x64 drawing using 200 distinct colors', () => {
    const doc = makeDoc(64, (x, y) => `#${((y * 64 + x) % 200).toString(16).padStart(6, '0')}`);
    const decoded = decodeDocument(encodeDocument(doc)!);
    expect(decoded).toEqual(doc);
  });

  it('normalizes colors to lowercase', () => {
    const doc = makeDoc(16, () => '#FF004D');
    expect(decodeDocument(encodeDocument(doc)!)!.pixels[0]).toBe('#ff004d');
  });

  it('returns null when more than 255 distinct colors are used', () => {
    const doc = makeDoc(64, (x, y) => `#${(y * 64 + x).toString(16).padStart(6, '0')}`);
    expect(encodeDocument(doc)).toBeNull();
  });

  it('builds a share URL whose hash decodes back to the same artwork', () => {
    const doc = makeDoc(16, (x) => (x === 3 ? '#fff1e8' : null));
    const url = buildShareUrl(doc, 'https://example.test/editor?x=1#old')!;
    expect(new URL(url).pathname).toBe('/editor');
    expect(new URL(url).search).toBe('?x=1');
    expect(readDocumentFromHash(new URL(url).hash)).toEqual(doc);
  });
});

describe('URL hash decoding rejects invalid input', () => {
  const valid = encodeDocument(createBlankDocument(16))!;

  it('returns null for an empty hash', () => {
    expect(readDocumentFromHash('')).toBeNull();
    expect(readDocumentFromHash('#')).toBeNull();
  });

  it('rejects an unknown version', () => {
    expect(decodeDocument(valid.replace('v1.', 'v9.'))).toBeNull();
  });

  it('rejects sizes other than 16, 32 and 64', () => {
    expect(decodeDocument(valid.replace('.16.', '.20.'))).toBeNull();
    expect(decodeDocument(valid.replace('.16.', '.8.'))).toBeNull();
  });

  it('rejects pixel data whose length does not match the size', () => {
    const [v, , colors, data] = valid.split('.');
    const shortData = bytesToBase64Url(new Uint8Array(100));
    expect(decodeDocument([v, '16', colors, shortData].join('.'))).toBeNull();
    expect(decodeDocument([v, '16', colors, data + 'AAAA'].join('.'))).toBeNull();
  });

  it('rejects invalid color entries', () => {
    expect(decodeDocument('v1.16.zzzzzz.' + bytesToBase64Url(new Uint8Array(256)))).toBeNull();
    expect(decodeDocument('v1.16.ff00.' + bytesToBase64Url(new Uint8Array(256)))).toBeNull();
  });

  it('rejects a pixel index that points past the palette', () => {
    const bytes = new Uint8Array(256);
    bytes[0] = 2; // only one color defined below
    expect(decodeDocument(`v1.16.ff004d.${bytesToBase64Url(bytes)}`)).toBeNull();
  });

  it('rejects malformed structure', () => {
    expect(decodeDocument('not a link')).toBeNull();
    expect(decodeDocument('v1.16.ff004d')).toBeNull();
  });
});
