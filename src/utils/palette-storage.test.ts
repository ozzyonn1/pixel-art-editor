import { describe, expect, it } from 'vitest';
import { DEFAULT_PALETTE } from '../editor/palette';
import { PALETTE_STORAGE_KEY, loadCustomColors, saveCustomColors } from './palette-storage';

function memoryStorage(initial?: string): Storage {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(PALETTE_STORAGE_KEY, initial);
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    clear: () => data.clear(),
    key: () => null,
    get length() {
      return data.size;
    },
  } as Storage;
}

describe('loadCustomColors', () => {
  it('returns an empty list when nothing is stored', () => {
    expect(loadCustomColors(memoryStorage())).toEqual([]);
  });

  it('keeps valid custom colors and drops invalid or duplicate ones', () => {
    const stored = JSON.stringify(['#123456', 'not-a-color', '#ABCDEF', DEFAULT_PALETTE[0], '#123456', 42]);
    expect(loadCustomColors(memoryStorage(stored))).toEqual(['#123456']);
  });

  it('recovers from corrupt JSON and non-array data', () => {
    expect(loadCustomColors(memoryStorage('{oops'))).toEqual([]);
    expect(loadCustomColors(memoryStorage('{"a":1}'))).toEqual([]);
  });

  it('returns an empty list when storage is unavailable', () => {
    expect(loadCustomColors(undefined)).toEqual([]);
  });
});

describe('saveCustomColors', () => {
  it('writes the list as JSON under the versioned key', () => {
    const storage = memoryStorage();
    saveCustomColors(['#123456'], storage);
    expect(JSON.parse(storage.getItem(PALETTE_STORAGE_KEY)!)).toEqual(['#123456']);
  });

  it('does not throw when storage is full or missing', () => {
    const full = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    } as unknown as Storage;
    expect(() => saveCustomColors(['#123456'], full)).not.toThrow();
    expect(() => saveCustomColors(['#123456'], undefined)).not.toThrow();
  });
});
