# Pixelsmith: Pixel Art Editor

![Pixelsmith editor with a pixel heart drawn on a 32×32 grid](docs/images/editor.png)

**[Live demo](https://ozzyonn1.github.io/pixel-art-editor/)** · A browser-only pixel art editor built with React 19, Vite, TypeScript, Tailwind CSS and the Canvas API. There is no backend: artwork lives in the URL and user palettes live in `localStorage`.

## Features

- Grid sizes 16×16, 32×32 and 64×64
- Pencil, eraser, flood fill and color picker
- Undo / redo with keyboard shortcuts
- 16 default colors plus user-added colors saved to `localStorage`
- Export as PNG at 10× scale
- Share link: the artwork is encoded in the URL hash
- Works with mouse, pen and touch; responsive down to 360 px wide

## Live demo

Try it in the browser: **https://ozzyonn1.github.io/pixel-art-editor/**

The demo is built from `main` by `.github/workflows/pages.yml`. A share link copied from the demo starts with the demo's address, so it opens the same artwork there.

## Run it

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # start the dev server
npm test           # run unit and component tests
npm run build      # type-check and build for production
npm run preview    # serve the production build
```

## Keyboard shortcuts

| Keys                     | Action        |
|--------------------------|---------------|
| `Ctrl+Z` / `⌘Z`          | Undo          |
| `Ctrl+Shift+Z` / `Ctrl+Y`| Redo          |
| `P`                      | Pencil        |
| `E`                      | Eraser        |
| `F`                      | Fill          |

Shortcuts are ignored while focus is in a text or select field. The same list is shown in the in-app help panel.

## Drawing

- Drag with the mouse, pen or finger to draw. Fast drags are connected with straight lines.
- Fill replaces the connected area of the same color that you click.
- One drag is one undo step.

## How the share link works

The artwork is stored in the URL hash, so nothing is sent to a server:

```
https://<host>/#v2.<size>.<colors>.<data>
```

- `size` is 16, 32 or 64.
- `colors` lists the distinct colors in first-use order, without `#`.
- `data` is base64url of run-length pairs `[count, index]`: `count` is 1–255 and `index` is `0` for transparent or `n` for color `n` from the list. Runs go in row-major order, so an empty grid is a single short run. Older `v1` links still open.

The address bar updates on every change, so copying the address is the same as copying the share link. **Copy share link** puts the full URL on the clipboard. Opening a link with a valid hash restores the artwork. An invalid hash is ignored and you get a blank grid.

Limit: a drawing can use at most 255 distinct colors. Beyond that, the editor shows a notice, the share link is paused, and the address bar keeps the last valid link. PNG export still works.

## Project layout

```
src/editor/      reducer, history (undo stacks), tools (pencil, eraser, fill)
src/components/  Canvas, Toolbar, Palette, HelpPanel
src/utils/       URL-hash encoding, PNG export, palette storage
docs/            architecture notes
```

See [docs/architecture.md](docs/architecture.md) for the state flow and how undo history is stored.

## Tests and CI

- Reducer tests cover undo, redo, stroke grouping, fill and resize.
- Encoding tests cover round-trips and rejection of malformed hashes.
- One React Testing Library test covers the toolbar.

GitHub Actions (`.github/workflows/ci.yml`) runs type-check, tests and build on every push and pull request.
