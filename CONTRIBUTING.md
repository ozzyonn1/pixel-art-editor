# Contributing

Thanks for looking at Pixelsmith. This is a portfolio project, so the bar is clarity and tested behavior rather than feature count.

## Setup

```bash
npm install                 # frontend and tooling (also installs the Husky hooks)
cd server && npm install    # API, only if you work on the backend
```

Node.js 22 is required. The Docker stack in the README runs the API and PostgreSQL together.

## Workflow

1. Branch from `main`.
2. Make one logical change per commit.
3. Run the checks below before pushing.
4. Open a pull request. CI must pass before merge.

## Checks

| Area    | Command                                        |
| ------- | ---------------------------------------------- |
| Lint    | `npm run lint`                                 |
| Types   | `npm run typecheck`                            |
| Tests   | `npm run test:coverage`                        |
| Browser | `npm run e2e`                                  |
| Format  | `npm run format:check` (fix: `npm run format`) |
| API     | `cd server && npm test && npm run test:e2e`    |

Coverage thresholds are enforced: 85% lines and functions, 75% branches.

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/). Commitlint checks each message on commit.

- Subject: `type(scope): summary`, at most 72 characters. Types: `feat`, `fix`, `test`, `docs`, `chore`, `ci`, `refactor`, `perf`, `style`.
- Body: add one only when the reason is not obvious. Wrap lines at 100 characters.
- Do not rewrite history on `main` without agreement.

## Decisions

Significant design choices are recorded in [docs/decisions](docs/decisions). Add a new record when a change alters how the system is structured or stored.

## Security

Never commit `.env` files or credentials. `.env.example` holds placeholders only. Report security issues privately rather than in a public issue.
