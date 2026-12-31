# AGENTS.md

Follow [CONTRIBUTING.md](.github/CONTRIBUTING.md) for the development workflow.

## Working in this repository

- Check relevant source, tests, and docs before editing.
- Treat source and tests as authoritative when `apps/manual` differs.
- Edit `package.json` only when explicitly requested.

## Code style

- Favor simple APIs and readable types. Use named interfaces for contracts and simple unions or generics where they
  clarify the API.
- Use classes for stateful behavior and plain objects for data such as options and event payloads. Reuse existing
  classes and abstractions where they fit.
- Put each interface in its own file. Options and context interfaces may live with their related class.
- Follow nearby conventions when choosing between enums and literal unions.
- Prefer `null` for explicitly empty or cleared state when it fits the API. Use `undefined` when it better expresses
  the API's semantics. Preserve existing API contracts.
- Always use a `constructor` for non-static class member field initializations.
- Prefer direct method calls where practical and avoid unnecessary callback allocation in hot paths.

## Documentation

- Keep `README.md` short and aimed at first-time users.
- Document new classes, members, and functions with JSDoc, including private members and file-local helpers. Explain
  parameters, return values, and assumptions where they need clarification.
- Document public API behavior, defaults, and edge cases in JSDoc on the relevant exported type or member. Explain
  implementation decisions and invariants in nearby source comments.

## Exports

- Re-export public and internal library modules through the relevant `index.ts`.
- Mark implementation-only exports with `@internal`. TypeDoc and published declarations omit these exports. Tests
  resolve types from source and run against the built library, where the exports remain available.

## Verification

- Reuse existing tests where they cover the change. Add focused cases for affected behavior that lacks coverage.
- Use `*.page.ts` scripts with static imports for browser-side test code. Keep navigation and assertions in specs.
- Use focused checks and their build steps from the [testing guide](.github/CONTRIBUTING.md#testing) during development.
- Run `pnpm test` before considering library or test changes complete.
- If a check fails and the cause is unclear, compare against the baseline (`HEAD` for uncommitted changes).
  Prefer a separate worktree. Report the checks run and any failures reproduced on the baseline.
