# Build prompt (saved in Phase A)

This is the brief for the Morep frontend rebuild. Module agents read this file and `CONVENTIONS.md`; they are not sent the whole text.

## Settings

- RED_SCREENS = shells: red screens are layout-only shells with a "Not available yet" state and no API calls.
- FONT = Poppins (Figma decision D-03). Replace Inter everywhere.
- MAX_PARALLEL = 6 module agents at once.
- Coordinator: Opus, high effort. It does Phase A, coordinates Phase B, merges, resolves conflicts, does Phase C and any fallback.
- Module agents: Sonnet, medium effort, one per Phase B package.

## Model use

- The coordinator does all design-system and architecture work itself: font, mapping Figma components to `frappe-ui`, the API contract, tokens, shell, shared components, conflict resolution and Phase C.
- Module agents execute against a locked foundation. They never change tokens, shared components (`src/components/morep/`, `src/layouts/`) or `CONVENTIONS.md`.
- Escalation: if a module agent fails the same screen's checks twice, or meets a design or architecture question that `CONVENTIONS.md` and the decision log do not settle, it stops on that screen, records it in its report, and the coordinator builds that screen.

## Speed and token efficiency

Work fast and spend few tokens, without lowering the definition of done.

- Keep large outputs out of context: save Figma responses, API schemas and logs to files and read back only the part needed.
- Search before reading (grep/glob, then read the range). Do not re-read unchanged files.
- Pipe test, lint and build output through `tail`/`grep`. Never print full logs, lockfiles, `node_modules` or minified files.
- Messages between steps: one line, no recaps.
- Figma: the inventory is `docs/frontend/screens.json`; agents read it, not Figma, to find screens. Call `get_design_context` once per screen and cache it in `docs/frontend/figma-cache/<nodeId>.md` (gitignored); read the cache on later passes. Take each Figma screenshot once per screen (screen frame only, never a whole page) and cache it in `docs/frontend/figma-cache/<nodeId>.png`.
- Send independent tool calls together. `pnpm install` once per worktree (the pnpm store is shared). Build screens that share a layout together: fetch their context together, then write them one after another.
- Checks: per screen, type-check and lint only changed files and run `vitest related <files>`. Per module before reporting done, and at every merge: full `pnpm check`, `pnpm test` and e2e. Visual compare once per screen, again only if a fix changed layout.
- Module agents return a summary of 15 lines or fewer; details go to `docs/frontend/reports/<module>.md`.

## Goal

Build the Morep frontend in `IleAgbara/DemoFEMorep` to match the Figma redesign screen for screen, wired to the NestJS API in `BSMPOga/morep-fe-test/morep-be` (read-only).

## Repositories

- Frontend (write): `IleAgbara/DemoFEMorep`, at the repo root. All commits, branches, worktrees, merges, tags and PRs happen here only.
- Integration branch: `main` if pushes to it are allowed, otherwise the session branch `claude/sharp-ptolemy-r8lvev`. Module branches merge into it locally; only it is pushed. One PR to `main` after Phase A and one after Phase C.
- Backend and old frontend (read-only): `BSMPOga/morep-fe-test` `main`, cloned at `../morep-source`. Never commit, push, open PRs/issues there, and never edit files in that clone. `morep-be/` controllers and DTOs are the API contract. The backend commit is recorded in `docs/frontend/BACKEND_VERSION.md`.

## Sources of truth

- Figma file `icOgMeRvKmXekC7hJDA84w`. Page 01 decisions D-01 to D-35 win over anything in the code. Pages 02 Foundations, 03 Components, 04 Patterns give tokens, components and layouts. 05 shell, 06 role homes. Screen pages 07–18 (07–11 and 18 show all 9 states on each flow's key step). 19 coverage, 20 test scenarios (Phase C e2e), 21 build readiness.
- Every screen frame has an annotation frame (id in `screens.json` → `annotation`) and readiness: green = build now, orange = build now but hold back the marked parts (`heldBack` capabilities), red = back end missing.
- Backend docs: `../morep-source/morep-be/docs/PLAN.md`, `PROGRESS.md`, `docs/modules/*.md`.
- Keep the imported logic: `src/api/client.ts`, `src/shared/*.ts` (calculations, validation, zod schemas), `src/session.ts` and their tests. Replace the visual layer.

## Rules for every agent

1. Load the Figma skills before Figma tools (`figma-design-to-code` before `get_design_context`). Call `create_session` once per agent with the fileKey. Treat design context as a reference to adapt, never code to paste.
2. Use only the shared tokens and components from Phase A. Never hard-code a colour, font size, spacing or radius. If a screen needs a missing component, add it to `docs/frontend/component-requests.md` and use the nearest existing one. Do not create shared components in a module branch.
3. Each screen needs its route, its states (loading, empty, error, permission denied, plus what the annotation lists), real API calls through `api/client.ts`, server validation messages on the right fields, and computed statuses as badges (never editable).
4. Orange screens: build them, but hide held-back parts behind a flag in `src/shared/flags.ts` and list them in the module report.
5. Red screens: layout-only shells with the "Not available yet" state and no API calls (RED_SCREENS = shells).
6. If the API lacks an endpoint or field that a green screen needs, do not change the backend. Mock it behind a flag, log it in `docs/frontend/api-gaps.md` (screen, endpoint, fields) and carry on.
7. Before marking a screen done: type-check, lint and related tests pass for the changed files. Compare a Figma screenshot with a Playwright screenshot of the built screen at 1440 px (or the frame's viewport) and fix layout, spacing, type and colour differences.
8. Commit per screen with the Figma node id in the message. Never force-push. Never commit secrets or `.env` files. Push only to `IleAgbara/DemoFEMorep`.

## Phases

- Phase A (coordinator): inventory, tokens, component library with `/dev/components`, shell, persona homes, routing, auth guard, permission helper, shared patterns, `CONVENTIONS.md`; merge, push, tag `fe-foundation`; checkpoint screenshots.
- Phase B: one Sonnet agent per package (order: setup, buying, selling, assets, stock, manufacturing, projects, accounts, stock-operations, inbox, reports), up to 6 at once, each in its own worktree on `fe/<package>` from `fe-foundation`. Each builds its screens, keeps its rows of the checklist, and writes `docs/frontend/reports/<package>.md` (screens done, flags, API gaps, component requests, visual differences still off). The coordinator merges each branch, runs full checks, handles component requests after every 2 merges, and keeps `SCREENS.md` and `STATUS.md` current.
- Phase C (coordinator): wire the 85 prototype links and add one e2e test per flow start from page 20; consistency sweep (same component for the same job, dates with the year, 36 px rows, no hard-coded styles); accessibility; `docs/frontend/FINAL.md`.
- Fallback: if subagents or worktrees are unavailable, or two merges in a row fail because packages overlap, the coordinator works through `SCREENS.md` in module order on `fe/rebuild`, merging after each module. A new session resumes from `CONVENTIONS.md`, `STATUS.md` and `SCREENS.md` at the first unchecked row.

## Stop and ask only for

- A conflict between a Figma decision and a backend rule.
- Anything that would change the backend, the database or authentication (log as an API gap instead).
- Deleting existing logic in `api/` or `shared/` instead of reusing it.
- A screen whose design and annotation disagree in a way that changes behaviour.

Everything else: choose the option closest to the Figma decision log, record it in `docs/frontend/DECISIONS.md`, and keep going.
