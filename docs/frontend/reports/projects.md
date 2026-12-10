# Projects package report

Branch `fe/projects` (from `fe-foundation`). Code in `src/screens/projects/`, e2e `e2e/projects-morep.spec.ts`.

## Screens

| Code      | Node                                                                  | Status | Notes                                                                                                                                                                                                                       |
| --------- | --------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRJ.1.1   | 26:1056                                                               | done   | Cockpit on real project and task data; "At risk" chip computed (overdue task or budget ahead of the work). Money cards behind `projectMoneyCard`. No "Who" column (no task owner in the API).                               |
| PRJ.1.2   | 26:1303                                                               | done   | Draft timesheets with overlap check per person; Approve submits the clean ones. Waiting chip and Return behind `timeApproval` (Return disabled).                                                                            |
| PRJ.1.3   | 26:1520                                                               | done   | Green. Billable hours, service item, Create invoice (one draft invoice per timesheet). Blocked banner when a draft timesheet of the project has billable hours; the API's own refusals show in the same banner.             |
| PRJ.2.1   | 26:1693                                                               | done   | Draft claims, select and Approve N (marks Approved, submits). Receipt column not built (CAP-21); Check column mock behind `expensePolicyChecks`.                                                                            |
| PHONE.4.1 | 20:5770 default, 20:5887 validation, 20:6119 success, 20:6233 offline | done   | One component. Validation from client zod and the API's 422 fields; success banner; offline banner and "Queue send" (queue only with `offlineQueue`). AI read (confidence, photo) behind `receiptReading` with mock values. |
| PHONE.4.1 | 20:6003 (blocked by rule, red)                                        | shell  | Same route and component; the blocked banner shows only what the API (or a missing employee link) refuses. The 60-day late-claim policy (CAP-62) does not exist, so that exact message never appears.                       |
| PHONE.5.1 | 20:6352                                                               | done   | Green. Today's time of the signed-in user (timesheet by user), Add time, Submit day.                                                                                                                                        |

Counts: done 8 frames (6 screens), shell 1, blocked 0.

## Flags added (`src/shared/flags.ts`)

`projectMoneyCard` (CAP-10), `timeApproval` (CAP-05), `expensePolicyChecks` (CAP-62), `receiptReading` (CAP-21, CAP-01). `offlineQueue` (existing, CAP-26) also queues expenses.

## API gaps

See `api-gaps.md`, section `## projects`.

## Component requests

See `component-requests.md`: phone page heading and pinned primary action; selected-row tint.

## Visual differences still open

- Phone heading truncates with the status chip ("Check what ..."): `JobPage` heading size is shared.
- Phone primary button is under the form, not pinned above the tab bar.
- Cockpit has no "Who" column and no GL timestamp; selected rows on the claims list are not tinted.
- Figma shows sample data (PRJ-0031, week of 7 Dec); screens show the company's real data.
- Screens were compared by eye against the cached PNGs at 1440 and 390 px.

## Escalations

None. The Figma skill `figma-design-to-code` was not available in this session, so screenshots were taken with `get_screenshot` and the design context was not used.

## Checks

`vue-tsc`, eslint, prettier clean; `vitest` for `src/screens/projects`; e2e (4 tests) pass on ports 3370/5470.
