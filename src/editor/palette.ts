import type { Color } from './types';

/** The 16 built-in colors. */
export const DEFAULT_PALETTE: readonly Color[] = [
  '#000000',
  '#1d2b53',
  '#7e2553',
  '#008751',
  '#ab5236',
  '#5f574f',
  '#c2c3c7',
  '#fff1e8',
  '#ff004d',
  '#ffa300',
  '#ffec27',
  '#00e436',
  '#29adff',
  '#83769c',
  '#ff77a8',
  '#ffccaa',
];

export const HEX_COLOR = /^#[0-9a-f]{6}$/;
