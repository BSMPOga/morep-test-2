# Status

## Phase A — foundation (coordinator)

- [x] Inventory: 267 screens (48 green, 141 orange, 78 red), 85 prototype links — `screens.json`, `SCREENS.md`.
- [x] Tokens from Figma variables; Poppins; light only.
- [x] Component library (`src/components/morep/`), `/app/dev/components`, unit tests.
- [x] Shell (IA.1), menu tree (IA.4), rail by grants (IA.2), Go to (IA.5), persona homes (HOME.1–14), `/app` routing, auth guard, flags.
- [x] Patterns (`src/layouts/`): JobPage, ListPage, NextStepBar, InboxPage, ReportPage, states; `/app/dev/patterns`.
- [x] CONVENTIONS.md, DECISIONS.md, api-gaps.md, component-requests.md.
- [x] Code Connect: refused by Figma (plan); mapping kept in `code-connect.md` to publish later.
- [x] Full checks: `pnpm check` clean, 147 unit tests pass, e2e 17 passed / 6 failed (the 6 baseline failures below, unchanged). New: `e2e/shell.spec.ts` (desktop shell, folded flyout).
- [x] Integration branch `claude/sharp-ptolemy-r8lvev` (pushing straight to `main` skipped: changes reach `main` by PR), tag `fe-foundation`, PR to `main`, checkpoint screenshots in `checkpoint/`.

## Baseline (imported app, before any change)

e2e against the real API: 16 passed, 6 failed. The 6 failures are in the classic desk's link fields and pre-date this work (accounts payment references, banking bank account value, documents account option, manufacturing-extended, setup chart of accounts and item UOM). They are tracked here, not fixed in Phase A.

## Phase B — packages

| Package          | Branch                | State    | Screens           | Merged                                                                                |
| ---------------- | --------------------- | -------- | ----------------- | ------------------------------------------------------------------------------------- |
| setup            | `fe/setup`            | finished | 4 done, 4 shell   | merged; e2e 19 passed, 6 baseline failures                                            |
| buying           | `fe/buying`           | finished | 19 done, 11 shell | merged; check clean, unit tests pass                                                  |
| selling          | `fe/selling`          | finished | 22 done, 4 shell  | merged                                                                                |
| assets           | `fe/assets`           | finished | 8 done            | merged                                                                                |
| stock            | `fe/stock`            | finished | 44 done, 9 shell  | merged                                                                                |
| manufacturing    | `fe/manufacturing`    | finished | 13 done           | merged                                                                                |
| projects         | `fe/projects`         | finished | 9 done, 1 shell   | merged; check clean, 151 unit tests; full e2e 31 passed, the 6 baseline failures only |
| inbox            | `fe/inbox`            | finished | 10 done, 7 shell  | merged; InboxPage count chip and status line added after merge                        |
| accounts         | `fe/accounts`         | finished | 24 done, 32 shell | merged; shell e2e moved to Close the month                                            |
| stock-operations | `fe/stock-operations` | finished | 11 done, 2 shell  | merged                                                                                |
| reports          | `fe/reports`          | finished | 2 done, 1 shell   | merged                                                                                |

Component requests from setup, buying, stock, manufacturing and projects are handled in the shared library (`component-requests.md`, F-21): `MLinesTable`, `MScanPanel`, wrapping and tinted table rows, phone-pinned `JobPage` footer, phone heading size, blocked-banner reference. Screens built before switch over in the Phase C sweep.

Unit tests run with a 60 s timeout (`vite.config.ts`): the register view's 250-country list took over 20 s with six agents on the machine; alone it takes under 2 s.

Agents could not call the Figma MCP in their worktrees; the coordinator cached every non-red screen's PNG in `figma-cache/` for the later packages.

Phase B complete: 267 screens, 193 done, 74 shells (all red or a red state of a built step), 0 blocked.

## Phase C

- [x] Prototype links: `scripts/audit-links.py`; 30 cross-screen links wired, 3 shell overlays, 12 to or from shells, 1 not wireable (F-26). Fixed P2P.2.2 → P2P.2.3, P2P.7.1 → P2P.7.2, MFG.2.1 → MFG.2.2.
- [x] Page 20 scenarios: `SCENARIOS.md`, `e2e/scenarios.spec.ts` (9 pass, 17 skipped with reasons). Found and fixed: request form had no Deliver to (F-28); focus lost after Go to (F-27).
- [x] Sweep: component requests handled in the library (F-21); screens switched to `MLinesTable`, `MTable` wrap and `MScanPanel`; phone Primary pinned (JobPage footer); select double chevron fixed.
- [x] Accessibility: axe WCAG 2.1 A/AA on 45 routes at 1440 and 390, no violations after making table scroll boxes focusable; skip link.
- [x] `FINAL.md` with API gaps by backend module.
