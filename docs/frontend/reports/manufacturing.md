# Manufacturing package report

Branch `fe/manufacturing` from `fe-foundation`. All screens use the real API (`/documents`, `/masters`, `/stock/balance`); nothing mocked except as listed.

## Screens

| Code                                   | Figma node                         | Status        | Notes                                                                                                                                                                                  |
| -------------------------------------- | ---------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MFG.1.1 Plan what to make              | 25:5                               | done          | Draft work orders with a stock check per material; Release N sends the ready ones (submit).                                                                                            |
| MFG.1.2 Release a work order           | 25:270                             | done          | Blocked state from the shortage (computed from `/stock/balance`); Release submits the order. "Use substitute" disabled.                                                                |
| MFG.2.1 Watch the line                 | 25:529                             | done          | Plant floor workstation status + open job cards; refresh every 30 s. "Who" is a dash.                                                                                                  |
| MFG.2.2 Finish a work order            | 25:771                             | done          | Manufacture stock entry made from the order and submitted; server messages shown as blocked/validation. Dispatch link not built (no sales route): next step goes back to the schedule. |
| MFG.3.1 Send work to a subcontractor   | 25:968                             | done          | Open subcontracting order (`?order=`, else latest open); Send material makes and submits the stock entry.                                                                              |
| MFG.3.2 Receive from the subcontractor | 25:1177                            | done          | Receipt made from the order, quantity edited, submitted; API limits shown as the banner.                                                                                               |
| MFG.4.1 Define how a product is made   | 25:1397                            | done          | `?bom=` shows a BOM; no query is the make-a-BOM form (item, materials, operations, submit). Correct (new version) = confirm, cancel + amend, then opens the draft in the record route. |
| PHONE.6.1 Record output on a job       | 20:6439, 20:6633, 20:6814, 20:6995 | done          | One component: default, validation (good + scrap over quantity), blocked (API 400), success (+ Reverse).                                                                               |
| PHONE.6.1 offline queued               | 20:7174                            | done (orange) | Behind flag `offlineQueue` (existing, CAP-26): record queues in localStorage and posts when back online.                                                                               |
| PHONE.7.1 Report a stop                | 20:7360                            | done (orange) | Open Downtime Entry. Add photo behind new flag `stopPhoto` (CAP-01).                                                                                                                   |

Counts: all 13 frames (8 routes) built: 13 done, 0 shell, 0 blocked.

## Flags added

`stopPhoto` (appended to `FLAG_NAMES`). `offlineQueue` (existing) is used on PHONE.6.1.

## API gaps / component requests

Logged in `docs/frontend/api-gaps.md` and `component-requests.md` under `## manufacturing` (substitute items, operator on job card, scrap on time log, pause/override, photo/assignee on a stop; sticky phone action bar, rule-code line on banners).

## Visual differences still open

- PHONE.7.1: Primary is in the header (JobPage) not a sticky bottom bar; title truncates on 390 px.
- Rule codes (BR-CTL-010 etc.) are not shown under blocked banners (JobPage does not pass `reference`).
- MFG.1.1 "For" column shows "Sales order demand" / "Reorder level", not the order number (ids only in the payload). Items show codes, not descriptive names.
- Screenshots were compared against the Figma PNGs for 1.1, 1.2, 2.1, 3.1, 3.2, 4.1, 6.1 (done state) and 7.1; blocked/success/validation frames of 6.1 and the finish/receive success states were not visually compared because stock-posting data could not be created on the shared dev DB (covered by e2e instead).
- Shell nav highlights "Production plans" on `/production/plan` (menu data, not this package).

## Checks

`pnpm check` passes. `pnpm test`: 144 pass; 3 tests in `src/modules/auth/auth-views.spec.ts` time out at the 5 s default under load and pass alone with a longer timeout (untouched file). e2e `e2e/manufacturing-morep.spec.ts` (2 tests, E2E ports 3360/5460) passes: plan, release/blocked, finish, shop floor, job card validation + record, stop report, BOM view/form, subcontracting empty states.

## Escalations

- The brief said Postgres and Redis were already running; Postgres was not accepting connections at first start and came up a little later. No services were restarted by this agent.
- Subcontracting send/receive and BOM create/correct were exercised only through the screens' empty/read paths in e2e (no subcontracting seed in a fresh company); send/receive actions follow the API's `/from/` mappings but have not been run end to end.
