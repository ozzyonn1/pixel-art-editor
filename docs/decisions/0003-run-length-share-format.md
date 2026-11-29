# 0003: Run-length encoding for share links (format v2)

## Status

Accepted. Supersedes the one-byte-per-pixel format `v1`, which is still decoded.

## Context

The first hash format stored one byte per cell. A blank 64×64 grid became about 5,400 characters of `AAAA…`. Long links are hard to read and fragile in chat apps.

## Decision

Store the cells as run-length pairs `[count, index]`, where `count` is 1–255 and `index` is the palette index. Encode the pairs with base64url. The version prefix changes to `v2`. The decoder accepts `v1` and `v2`.

## Consequences

- A blank 64×64 grid is one or two dozen characters, and a blank 16×16 grid is a single run.
- Decoding rejects runs that are zero-length, that overflow the grid, or that leave the grid short. Tests cover these cases.
- Old `v1` links keep working, so no shared link breaks.
- The API stores a different, non-compressed format (see 0004). The two formats are intentionally separate: links optimize length, and the API optimizes validation.
