# Architecture

## Layers

```
src/editor/      pure logic: types, tools, history, reducer   (no React, no DOM)
src/utils/       encoding (URL hash), PNG export, palette storage
src/components/  React UI: Canvas, Toolbar, Palette, HelpPanel
src/App.tsx      wires the reducer to components, keyboard shortcuts, URL sync
```

Rendering depends on the editor layer, never the reverse. The editor layer can be unit-tested without a browser.

## State flow

```
pointer event ──► Canvas computes cells (Bresenham line from last cell)
                       │
                       ▼
             dispatch({ type: 'paint', cells })
                       │
                       ▼
  editorReducer ──► applyTool(present, tool, cells, color) ──► new PixelDocument
                       │
                       ▼
  history.applyStrokeStep  (present = new doc, pending = pre-stroke snapshot)
                       │
  pointerup ──► dispatch({ type: 'endStroke' }) ──► history.finishStroke
                       │
                       ▼
  React re-renders <PixelCanvas artwork={present}>  ── draws pixels to <canvas>
  App effect ──► encodeDocument(present) ──► history.replaceState (URL hash)
```

- Tools are pure functions `(doc, cells, color) → doc`. They return the **same object** when nothing changed.
- The canvas never owns artwork state; it only reads `present` and emits cells.
- Palette colors and the custom palette live outside the undo history. Changing a color is not undoable.

## How undo history is stored

`src/editor/history.ts` keeps three stacks of immutable snapshots:

| Field     | Meaning                                                |
| --------- | ------------------------------------------------------ |
| `past`    | Documents before each committed change (max 100)       |
| `present` | The document currently shown                           |
| `future`  | Documents that were undone and can be redone           |
| `pending` | Snapshot taken when the current pointer stroke started |

Rules:

1. **One stroke = one undo step.** Every `paint` during a drag updates `present` only and sets `pending` (once). On `endStroke`, `pending` is pushed to `past` if the stroke changed anything.
2. **Discrete changes** (resize, clear) commit immediately, like a stroke.
3. **Undo** commits any open stroke, moves `present` onto the top of `past`, and pushes the old present onto `future`.
4. **Redo** does the reverse. Any new change clears `future`.
5. **Load** (from the URL hash) replaces the document and starts an empty history.

Snapshots are cheap because documents are never mutated: a new grid array is created only when a tool actually changes a cell. A 64×64 grid is 4096 entries, so 100 snapshots stay well under a few MB.

## Share link

`src/utils/encoding.ts` stores the artwork in `location.hash` as `v2.<size>.<colors>.<data>`:

- `colors` lists the distinct colors in first-use order.
- `data` is base64url of run-length pairs `[count, index]`: `index` 0 means transparent, `n` means `colors[n-1]`, and `count` is 1–255. Legacy `v1` links (one byte per pixel) still decode.

On load, `readDocumentFromHash` decodes and validates the hash. Invalid input falls back to a blank 32×32 grid. The app writes the hash back on every change with `history.replaceState`, so the address bar is always a valid share link.

## Pointer and touch

`PixelCanvas` uses Pointer Events with `touch-action: none` and `setPointerCapture`, so one code path handles mouse, pen and touch. Each event maps client coordinates to a cell index. Fast moves are filled in with a Bresenham line so there are no gaps.

## Keyboard drawing

The canvas is focusable (`role="application"`). Arrow keys move a cursor, clamped to the grid by the pure function `moveCursor` in `src/editor/cursor.ts`. Enter or Space dispatches a paint for the cursor cell followed by `endStroke`, so each key press is one undo step.

## Saving to the server

```
Save click ─► saveArtwork(doc) ─► toArtworkPayload ─► POST /artworks ─► { id }
                                                              │
   state.saved = { id, doc } ◄────────────────────────────────┘
   Share link ─► serverLinked (saved.doc === present) ? /artworks/<id> : #v2 hash
```

- The API payload is one byte per cell (`src/utils/artwork-payload.ts`). The URL hash stays run-length encoded. Both formats share `indexPixels`, so palette rules are identical.
- A server link is used only while the canvas still shows the saved document. Because documents are immutable, comparing references is enough to detect a change.
- Opening `?artwork=<id>` loads the artwork through `GET /artworks/:id` on startup. Failures show a status message and leave the editor usable.

## Server

`server/` is a NestJS app with three layers:

- **Controller** (`artworks.controller.ts`): routes, Swagger metadata, and the UUID check (`ParseUUIDPipe`).
- **DTOs** (`dto/`): `class-validator` rules, including `IsPixelDataForGrid`, which checks `pixels` against the sibling `width`, `height` and `palette`. The check uses `pixelDataError` from `pixel-data.ts`, which the unit tests cover directly.
- **Service and entity** (`artworks.service.ts`, `artwork.entity.ts`): TypeORM. The schema comes from a migration (`database/migrations/`). `synchronize` is off, and migrations run when the app starts.

The e2e suite runs the same app module against PostgreSQL, so the tests exercise the migrations, not a mocked schema.

## Performance

Each change redraws the canvas at native resolution (one canvas pixel per cell) and lets CSS scale it up with `image-rendering: pixelated`. A 64×64 redraw is 4096 `fillRect` calls at most, which is cheap per frame. The reducer copies the 4096-entry array only when a cell changes.
