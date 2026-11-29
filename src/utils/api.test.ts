import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBlankDocument } from '../editor/document';
import { ApiError, artworkUrl, isArtworkId, loadArtwork, saveArtwork } from './api';

const ID = '3f1c2a7e-8b1d-4c3a-9e2f-5a6b7c8d9e0f';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isArtworkId', () => {
  it('accepts UUIDs and rejects other text', () => {
    expect(isArtworkId(ID)).toBe(true);
    expect(isArtworkId('not-a-uuid')).toBe(false);
  });
});

describe('artworkUrl', () => {
  it('points at the artwork resource on the API', () => {
    expect(artworkUrl(ID)).toBe(`http://localhost:3000/artworks/${ID}`);
  });
});

describe('saveArtwork', () => {
  it('posts the payload and returns the new id', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ id: ID }, 201));
    vi.stubGlobal('fetch', fetchMock);

    await expect(saveArtwork(createBlankDocument(16))).resolves.toEqual({ id: ID });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:3000/artworks');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toMatchObject({ width: 16, height: 16, palette: [] });
  });

  it('reports a rejected artwork with the HTTP status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ message: 'bad' }, 400)));
    await expect(saveArtwork(createBlankDocument(16))).rejects.toMatchObject({ status: 400 });
  });

  it('reports when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(saveArtwork(createBlankDocument(16))).rejects.toThrow('unreachable');
  });
});

describe('loadArtwork', () => {
  it('fetches and rebuilds the artwork', async () => {
    const payload = {
      width: 16,
      height: 16,
      palette: ['#ff004d'],
      pixels: Buffer.alloc(256, 1).toString('base64url'),
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ id: ID, ...payload, createdAt: 'x' })));

    const doc = await loadArtwork(ID);
    expect(doc.size).toBe(16);
    expect(doc.pixels[0]).toBe('#ff004d');
  });

  it('does not call the server for an invalid id', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(loadArtwork('nope')).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a missing artwork', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, 404)));
    await expect(loadArtwork(ID)).rejects.toMatchObject({ status: 404 });
  });
});
