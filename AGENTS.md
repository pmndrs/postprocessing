# AGENTS.md

Follow [`CONTRIBUTING.md`](.github/CONTRIBUTING.md) for repository development and contribution guidance.

## Agent guidance

* Follow existing project patterns and inspect relevant source code, tests, and documentation before making assumptions.
* Keep changes focused and avoid unrelated refactoring.
* Use the project's scripts rather than invoking underlying tools directly.
* `pnpm run lint` is read-only; use `pnpm run format` when ESLint fixes are needed.
* Use `pnpm run build:js` before running unit tests if sources have been changed.
* Use `pnpm run build:test` before running E2E tests if sources have been changed.
* Distinguish pre-existing test failures from regressions introduced by the change.
* Content in `apps/manual` may be outdated; treat source code and tests as authoritative.
* Do not change `package.json` unless explicitly asked to do so.

Before considering a change complete, run the relevant checks from `CONTRIBUTING.md`, including `pnpm test` for final verification.

When a check fails, first determine whether the failure is caused by the change. If necessary, compare against the pristine baseline using `git stash` or a separate `git worktree`.
