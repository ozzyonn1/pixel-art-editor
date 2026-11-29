# Pixelsmith: Pixel Art Editor

[![CI](https://github.com/ozzyonn1/pixel-art-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/ozzyonn1/pixel-art-editor/actions/workflows/ci.yml)

![Pixelsmith editor with a pixel heart drawn on a 32×32 grid](docs/images/editor.png)

**[Live demo](https://ozzyonn1.github.io/pixel-art-editor/)** · A pixel art editor that runs in the browser. Drawing, undo/redo and share links work with no server. An optional NestJS API lets you save artworks and load them by id.

## Features

- Grids of 16×16, 32×32 and 64×64
- Pencil, eraser, flood fill and color picker
- Undo and redo with keyboard shortcuts; one drag is one undo step
- Keyboard drawing: arrow keys move a cursor, Enter or Space paints it
- 16 default colors plus your own colors, saved in `localStorage`
- Export as PNG at 10× scale
- Share link: the artwork is encoded in the URL hash, with no server needed
- Optional: save to the API and share a link to the saved artwork
- Mouse, pen and touch; responsive down to 360 px wide

## Live demo

**https://ozzyonn1.github.io/pixel-art-editor/**

The demo is a static build with no API behind it. Drawing, share links and PNG export work there. **Save** reports that the server is unreachable, and the URL-hash link still works. Run the API locally to try saving (see below).

## Quick start

Requires Node.js 22, the version CI uses.

```bash
npm install
npm run dev              # editor at http://localhost:5173
```

The editor works on its own. You do not need the API for drawing, undo, share links or PNG export.

## Run with the API

The API needs PostgreSQL 13 or newer. The Docker Compose file starts both.

1. Copy the environment template and set a password:

   ```powershell
   Copy-Item .env.example .env
   # then edit .env and set POSTGRES_PASSWORD
   ```

2. Start the stack (PostgreSQL and the API on port 3000):

   ```bash
   docker compose up --build
   ```

   Migrations run automatically when the API starts.

3. Start the editor, which talks to `http://localhost:3000` by default:

   ```bash
   npm run dev
   ```

   To point the editor at another API, set `VITE_API_URL` at build time.

Without Docker, run PostgreSQL yourself, set the `DATABASE_*` variables from `.env.example`, and then:

```bash
cd server
npm install
npm run migration:run    # create the table
npm run start:dev        # API on http://localhost:3000
```

Swagger UI is at **http://localhost:3000/api/docs**.

### API

| Method | Path            | Purpose                                                             |
| ------ | --------------- | ------------------------------------------------------------------- |
| `POST` | `/artworks`     | Save a grid. Returns `201` with `{ "id": "<uuid>" }`.               |
| `GET`  | `/artworks/:id` | Load a saved grid. `404` if it does not exist, `400` if not a UUID. |
| `GET`  | `/health`       | Liveness check.                                                     |

Request body for `POST /artworks`:

```json
{
  "width": 16,
  "height": 16,
  "palette": ["#000000", "#ff004d"],
  "pixels": "AQEBAQ..."
}
```

Validation rules, enforced in the DTOs and tested:

- `width` and `height` must each be 16, 32 or 64.
- `palette` has 1 to 255 entries, each `#rrggbb`.
- `pixels` is base64url of exactly `width × height` bytes, in canonical form. Byte `0` is transparent and byte `n` is `palette[n − 1]`, so no byte may exceed the palette length.

The database enforces the grid sizes again with a `CHECK` constraint, so bad data cannot get in around the API.

Example:

```bash
# 256 transparent cells for a 16x16 grid, base64url-encoded
PIXELS=$(node -p "Buffer.alloc(256).toString('base64url')")
curl -X POST http://localhost:3000/artworks \
  -H "Content-Type: application/json" \
  -d "{\"width\":16,\"height\":16,\"palette\":[\"#000000\"],\"pixels\":\"$PIXELS\"}"
```

### Share links

- **Share link** (no server): the artwork lives in the URL hash, so nothing is sent anywhere. See [How the share link works](#how-the-share-link-works).
- **Save** (with the API): the artwork is stored on the server, and the share link switches to `/artworks/<id>`. Opening `?artwork=<id>` on the editor loads it. Once you change the drawing, the share link goes back to the hash until you save again.
- If the API is down, Save reports it and the hash link keeps working.

## Keyboard shortcuts

| Keys                      | Action                          |
| ------------------------- | ------------------------------- |
| `Ctrl+Z` / `⌘Z`           | Undo                            |
| `Ctrl+Shift+Z` / `Ctrl+Y` | Redo                            |
| `P`                       | Pencil                          |
| `E`                       | Eraser                          |
| `F`                       | Fill                            |
| Arrow keys                | Move the cursor on the canvas   |
| `Enter` or `Space`        | Paint the cell under the cursor |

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

The address bar updates on every change, so copying the address is the same as copying the share link. Opening a link with a valid hash restores the artwork. An invalid hash is ignored and you get a blank grid.

Limit: a drawing can use at most 255 distinct colors. Beyond that, the editor shows a notice, the share link is paused, and the address bar keeps the last valid link. PNG export still works.

## Performance

Measured on the development machine, in headless Microsoft Edge, on a 64×64 grid. Run it with `PERF=1 npm run e2e -- e2e/perf.spec.ts --project=desktop` (PowerShell: `$env:PERF=1; npm run e2e -- e2e/perf.spec.ts --project=desktop`):

| Measure                        | Result      |
| ------------------------------ | ----------- |
| Median frame interval          | 3.1 ms      |
| 95th percentile frame interval | 3.2 ms      |
| Frames longer than 33 ms       | 3 of 1,268  |
| Pointer moves in one stroke    | 600 (4.7 s) |

These numbers show the browser keeps up with a long stroke. The 600 moves took 4.7 s because the test driver sends each move as a round trip, so the driver is the bottleneck here, not the app. This is one machine and one browser, not a laptop benchmark.

## Project layout

```
src/editor/      reducer, history (undo stacks), tools, keyboard cursor
src/components/  Canvas, Toolbar, Palette, HelpPanel
src/utils/       URL-hash encoding, API payload and client, PNG export, palette storage
server/          NestJS API: artworks module, migrations, Dockerfile
e2e/             Playwright browser tests (desktop and 360 px)
docs/            architecture notes and decision records
```

See [docs/architecture.md](docs/architecture.md) for the state flow and how undo history is stored, and [docs/decisions](docs/decisions) for the reasons behind the main choices.

## Tests and quality

| Command                         | What it runs                                                |
| ------------------------------- | ----------------------------------------------------------- |
| `npm run lint`                  | ESLint across the frontend and server                       |
| `npm run typecheck`             | TypeScript for the frontend                                 |
| `npm run test:coverage`         | Frontend unit and component tests, with coverage thresholds |
| `npm run e2e`                   | Playwright tests in the browser (desktop and 360 px)        |
| `npm run format:check`          | Prettier check                                              |
| `cd server && npm test`         | API unit tests (validation and service)                     |
| `cd server && npm run test:e2e` | API end-to-end tests against PostgreSQL (see below)         |

- Frontend coverage is enforced in CI. The build fails below 85% of lines and functions or 75% of branches.
- The API e2e tests need a PostgreSQL database. Set the `DATABASE_*` variables from `.env.example` first, then run the command above. CI starts PostgreSQL as a service.
- Husky runs lint and typecheck before each commit and commitlint checks each commit message against Conventional Commits.

GitHub Actions (`.github/workflows/ci.yml`) runs three jobs on every push and pull request: the frontend checks and build, Playwright in Chromium, and the API against a PostgreSQL service. Dependabot keeps npm and Actions dependencies up to date.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow, commit style and checks. Release notes are in [CHANGELOG.md](CHANGELOG.md).
