import { describe, expect, it } from 'vitest';
import { createBlankDocument } from '../editor/document';
import type { Color, PixelDocument } from '../editor/types';
import { fromArtworkPayload, toArtworkPayload } from './artwork-payload';

function sample(): PixelDocument {
  const pixels: (Color | null)[] = Array.from({ length: 256 }, (_, i) =>
    i % 3 === 0 ? null : i % 2 === 0 ? '#ff004d' : '#29adff',
  );
  return { size: 16, pixels };
}

describe('artwork payload', () => {
  it('round-trips a drawing through the API format', () => {
    const doc = sample();
    const payload = toArtworkPayload(doc);
    expect(payload).not.toBeNull();
    expect(payload!.palette).toEqual(['#29adff', '#ff004d']); // first-use order
    expect(fromArtworkPayload(payload!)).toEqual(doc);
  });

  it('encodes a blank grid as one byte per cell', () => {
    const payload = toArtworkPayload(createBlankDocument(16))!;
    expect(payload.palette).toEqual([]);
    expect(Buffer.from(payload.pixels, 'base64url').length).toBe(256);
  });

  it('refuses to encode more than 255 colors', () => {
    const pixels = Array.from({ length: 256 }, (_, i) => `#${i.toString(16).padStart(6, '0')}`);
    expect(toArtworkPayload({ size: 16, pixels })).toBeNull();
  });

  it('rejects payloads whose size and cell count disagree', () => {
    const payload = { ...toArtworkPayload(createBlankDocument(16))!, height: 32 as const };
    expect(fromArtworkPayload(payload)).toBeNull();
  });

  it('rejects palette indices that point past the palette', () => {
    const bytes = Buffer.alloc(256, 0);
    bytes[0] = 3;
    const payload = {
      width: 16 as const,
      height: 16 as const,
      palette: ['#000000'],
      pixels: bytes.toString('base64url'),
    };
    expect(fromArtworkPayload(payload)).toBeNull();
  });
});
