# AGENTS.md

Follow [CONTRIBUTING.md](.github/CONTRIBUTING.md) for the development workflow.

## Working in this repository

- Check relevant source, tests, and docs before editing.
- Treat source and tests as authoritative when `apps/manual` differs.
- Document new classes, members, and functions with JSDoc, including private members and file-local helpers.
- Edit `package.json` only when explicitly requested.

## Exports

- Re-export public and internal library modules through the relevant `index.ts`.
- Mark implementation-only exports with `@internal`. They remain available to tests and are omitted from
  TypeDoc and published declarations.

## Verification

- Run `pnpm test` before considering library or test changes complete.
- If a check fails and the cause is unclear, compare against the baseline (`HEAD` for uncommitted changes).
  Prefer a separate worktree. Report the checks run and any failures reproduced on the baseline.
