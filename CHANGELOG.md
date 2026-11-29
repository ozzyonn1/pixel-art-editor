# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.0]

First public release.

### Added

- Pixel editor on 16×16, 32×32 and 64×64 grids with pencil, eraser, flood fill and color picker.
- Undo and redo (Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y). One drag is one undo step.
- Keyboard drawing on the canvas: arrow keys move a cursor, Enter or Space paints.
- Palette of 16 default colors plus custom colors saved in `localStorage`.
- PNG export at 10× scale.
- Share links that carry the artwork in the URL hash, using a run-length format (`v2`). Legacy `v1` links still open.
- NestJS API: `POST /artworks` and `GET /artworks/:id`, with Swagger UI at `/api/docs`.
- Validation of grid size, palette and pixel data in the API DTOs.
- Migrations for the `artworks` table, applied at startup. Schema sync is disabled.
- Save to server in the editor, with the share link switching to the saved artwork and the hash link as a fallback.
- Docker Compose stack with the API and PostgreSQL 16, and a `.env.example` template.
- Test suites: reducer, history, tools, encoding, API payload, React Testing Library component tests, Jest unit and e2e tests for the API, and Playwright browser tests at desktop and 360 px.
- CI for lint, types, tests, builds, browser tests and the API against PostgreSQL. GitHub Pages deploys the demo from `main`.
