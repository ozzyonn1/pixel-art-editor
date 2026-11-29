import { decodePixelData, pixelDataError } from './pixel-data';

const encode = (bytes: number[]): string => Buffer.from(bytes).toString('base64url');

describe('decodePixelData', () => {
  it('decodes canonical base64url', () => {
    expect(decodePixelData(encode([0, 1, 2]))).toEqual(Buffer.from([0, 1, 2]));
  });

  it('rejects standard base64 characters', () => {
    expect(decodePixelData('ab+/')).toBeNull();
  });

  it('rejects padding characters', () => {
    expect(decodePixelData('AQ==')).toBeNull();
  });

  it('rejects non-canonical encodings of the same bytes', () => {
    // "AQ" and "AR" both decode to byte 1, but only "AQ" is the canonical spelling
    expect(decodePixelData('AR')).toBeNull();
  });
});

describe('pixelDataError', () => {
  it('accepts data that matches the grid and palette', () => {
    expect(pixelDataError(encode(new Array(256).fill(1)), 16, 16, 1)).toBeNull();
  });

  it('rejects data with the wrong number of cells', () => {
    expect(pixelDataError(encode(new Array(255).fill(0)), 16, 16, 1)).toMatch(/decode to 256 bytes/);
  });

  it('rejects palette indices beyond the palette length', () => {
    expect(pixelDataError(encode([0, 2]), 1, 2, 1)).toMatch(/palette index 2/);
  });

  it('accepts index 0 (transparent) with an empty palette', () => {
    expect(pixelDataError(encode(new Array(256).fill(0)), 16, 16, 0)).toBeNull();
  });

  it('rejects non-canonical text', () => {
    expect(pixelDataError('not base64!', 16, 16, 1)).toMatch(/canonical base64url/);
  });
});
