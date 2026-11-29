import { DEFAULT_PALETTE, HEX_COLOR } from '../editor/palette';
import type { Color } from '../editor/types';

export const PALETTE_STORAGE_KEY = 'pixel-art-editor:custom-palette:v1';

/** Reads user-added colors. Corrupt or non-array data yields an empty list. */
export function loadCustomColors(storage: Storage | undefined = safeLocalStorage()): Color[] {
  if (!storage) return [];
  try {
    const parsed: unknown = JSON.parse(storage.getItem(PALETTE_STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<Color>(DEFAULT_PALETTE);
    const result: Color[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string' || !HEX_COLOR.test(item) || seen.has(item)) continue;
      seen.add(item);
      result.push(item);
    }
    return result;
  } catch {
    return [];
  }
}

export function saveCustomColors(
  colors: readonly Color[],
  storage: Storage | undefined = safeLocalStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(PALETTE_STORAGE_KEY, JSON.stringify(colors));
  } catch {
    // Storage full or disabled: the palette still works for this session.
  }
}

function safeLocalStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}
