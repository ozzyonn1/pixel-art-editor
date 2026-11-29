# 0002: Draw with the Canvas API, not SVG or the DOM

## Status

Accepted.

## Context

A 64×64 grid is 4,096 cells. Each stroke changes a few of them, and the editor must redraw quickly while the pointer moves.

## Decision

Render the artwork to one `<canvas>` at native resolution, one canvas pixel per cell, and let CSS scale it with `image-rendering: pixelated`. The grid lines and the hover cell are separate overlay elements that do not redraw the canvas.

## Consequences

- A redraw is one loop over the pixel array with `fillRect` calls. It stays cheap at 64×64 (see the performance section in the README).
- Scaling to any size is free, and the PNG export uses the same drawing code at 10×.
- Canvas is not accessible by default. The component compensates with a focusable `application` role, an aria-label describing the cursor, and keyboard drawing.
- Each cell is not a DOM node, so per-cell styling needs the overlay or the canvas itself.
