import type { PixelDocument } from '../editor/types';
import { fromArtworkPayload, toArtworkPayload, type ArtworkPayload } from './artwork-payload';

/** Base URL of the API. Set VITE_API_URL at build time; defaults to the local dev server. */
export const API_BASE_URL: string = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function isArtworkId(value: string): boolean {
  return UUID.test(value);
}

/** Public link to a saved artwork. */
export function artworkUrl(id: string): string {
  return `${API_BASE_URL}/artworks/${id}`;
}

export async function saveArtwork(doc: PixelDocument): Promise<{ id: string }> {
  const payload = toArtworkPayload(doc);
  if (payload === null) {
    throw new ApiError('Too many distinct colors to save (max 255).');
  }
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/artworks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiError('The server is unreachable.');
  }
  if (!response.ok) {
    throw new ApiError(`The server rejected the artwork (${response.status}).`, response.status);
  }
  const body = (await response.json()) as { id: string };
  return { id: body.id };
}

export async function loadArtwork(id: string): Promise<PixelDocument> {
  if (!isArtworkId(id)) throw new ApiError('That is not a valid artwork id.');
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/artworks/${id}`);
  } catch {
    throw new ApiError('The server is unreachable.');
  }
  if (!response.ok) {
    throw new ApiError(`Artwork could not be loaded (${response.status}).`, response.status);
  }
  const doc = fromArtworkPayload((await response.json()) as ArtworkPayload);
  if (doc === null) throw new ApiError('The server returned artwork this editor cannot show.');
  return doc;
}
