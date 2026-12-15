# Morep frontend: final report

The Figma redesign (`icOgMeRvKmXekC7hJDA84w`, pages 05–18) is built in `src/` as the `/app` experience, wired to the
NestJS API in `morep-be` (read-only; nothing in the backend was changed). The classic desk stays at `/desk`. Branch
`claude/sharp-ptolemy-r8lvev`; Phase A reached `main` by PR, Phase B and C by the closing PR.

## What was built

267 screens (Figma frames) from the inventory, 85 prototype links.

| Package          | Frames | Green | Orange | Red | Built (done) | Shell |
| ---------------- | -----: | ----: | -----: | --: | -----------: | ----: |
| foundation       |     30 |     3 |     24 |   3 |           27 |     3 |
| setup            |      8 |     0 |      4 |   4 |            4 |     4 |
| buying           |     30 |     2 |     17 |  11 |           19 |    11 |
| selling          |     26 |     2 |     18 |   6 |           22 |     4 |
| assets           |      8 |     7 |      1 |   0 |            8 |     0 |
| stock            |     53 |    11 |     34 |   8 |           44 |     9 |
| manufacturing    |     13 |    11 |      2 |   0 |           13 |     0 |
| projects         |     10 |     2 |      7 |   1 |            9 |     1 |
| accounts         |     56 |     0 |     24 |  32 |           24 |    32 |
| stock-operations |     13 |    10 |      1 |   2 |           11 |     2 |
| inbox            |     17 |     0 |      7 |  10 |           10 |     7 |
| reports          |      3 |     0 |      2 |   1 |            2 |     1 |
| **Total**        |    267 |    48 |    141 |  78 |          193 |    74 |

- Every green frame (48) and 140 of 141 orange frames are built on the real API. Orange frames hide their held-back
  capabilities (CAP-xx) behind 30 feature flags (`src/shared/flags.ts`, all off; `?flags=a,b` turns them on for a demo).
- Red frames are shells ("Not available yet", no API calls), as briefed. O2C.1.2 validation and waiting states are
  states of a built route. INBOX.1 approval-only states remain unavailable without an approvals API. The one orange
  shell is INV.1.1 "offline, queued": the offline queue for moves is not built (flag
  `offlineQueue` exists for phone receive, pick and expenses).
- Per-screen detail: `SCREENS.md` / `screens.json`; per-package notes and visual differences still open:
  `reports/<package>.md`.

Structure: tokens and Poppins from Figma variables (`src/styles/tokens.css`); 46 components in
`src/components/morep/` (catalogue at `/app/dev/components`); patterns in `src/layouts/` (JobPage, ListPage,
InboxPage, ReportPage, NextStepBar, states; `/app/dev/patterns`); the shell (rail by grants, module menu, folded
flyout, phone bars, Go to with Ctrl+K, persona homes) in `src/layouts/AppShell.vue` and `src/shell/`; each package's
screens in `src/screens/<package>/` with its own `routes.ts`. Rules: `CONVENTIONS.md`; choices: `DECISIONS.md` (F-01
to F-28).

## Prototype links (85)

`scripts/audit-links.py` checks every cross-route link against the code.

- 39 links stay on one route (a state change of the same screen: blocked, success, waiting); the shared states in
  `src/layouts/states.ts` render them from the API's answer (422 → validation, 400 → blocked, success bar after send).
- 46 links go to another screen. 30 are wired and checked by the script; 3 run through the shell's overlays (Go to,
  avatar menu, company switcher, IA.1.2–1.6), covered by `e2e/shell.spec.ts`; 12 start or end on a red shell
  (P2P.1.2 approve a request, P2P.5.x pay suppliers, INV.4.2 valuation updates, QA.1.2 non-conformance, SET.2.2,
  SET.3.x, SET.4.1), so they lead to or from the placeholder; 1 cannot be wired: PHONE.7.1 "Report a stop" → PHONE.7.2
  "Fix a stop" (the API links neither a stop to a repair nor a workstation to an asset; F-26).
- Fixed in Phase C: compare quotes → order form drafted from the quote (F-23), return → book the supplier credit
  (F-24), shop floor → finish the work order (F-25).

## Tests

- `pnpm check` (vue-tsc, eslint, prettier): clean. `pnpm test`: 166 unit tests pass (60 s timeout per test so they
  survive a loaded machine).
- e2e on the real API (`pnpm exec playwright test`): see "Last full run" below. New specs: `shell`, 11
  `<package>-morep` specs with 21 flow tests (setup, buying, selling, assets, stock, manufacturing, projects, inbox,
  accounts, stock-operations, reports), each starting at a package's flow starts, and `scenarios.spec.ts`.
- Page 20 scenarios (`SCENARIOS.md`, `e2e/scenarios.spec.ts`), one test each: 9 pass (TS-01, TS-02, TS-03, TS-04,
  TS-09, TS-10, AT-05, AT-14, AT-15) and 17 are skipped with their reason in the title: their frames are shells or
  need what the API lacks (approvals and delegation, a second user or company, period close, bank rules). TS-01 and
  AT-14 use Submit on a real draft where the design has Approve (no approvals API).
- The 6 classic-desk e2e failures that existed before any change (accounts:19, banking:16, documents:4,
  manufacturing-extended:16, setup:10, setup:50; link fields in `/desk`) are unchanged and untouched.

Last full run (merged tree, real API): 48 passed, 17 skipped (the page 20 scenarios above), 6 failed: exactly the 6
baseline classic-desk failures. Before this work the suite had 16 passed and those same 6 failed.

## Accessibility

- axe-core (WCAG 2.0/2.1 A and AA) on all 45 built routes without parameters, at 1440 and 390 px: no violations
  after the fix below.
- Fixed: scrolling tables were not reachable by keyboard on phone (now focusable regions); focus fell to the page body
  after Go to closed and there was no skip link (now "Skip to content" and focus moves to the content area, F-27).
  AT-14 (keyboard only) and AT-15 (blocked banner announced as an alert) are e2e tests.
- Every control has a visible label (MField), errors are tied to their field (`aria-describedby`), status chips have
  text and an icon, focus ring 2 px brand with 4 px offset.

## Consistency sweep

- Same job, same component: editable document lines use `MLinesTable` (move, count, receive, return, sales return);
  lists use `MTable`; scanning uses `MScanPanel`; phone Primary pinned above the tab bar in `JobPage`'s footer.
- No hard-coded colours or inline styles in screens (one arbitrary flex ratio in the inbox); dates go through
  `formatDate`/`formatDateTime` with the year (D-25); list rows are 36 px (`h-list-row`); `src/desk/tokens.spec.ts`
  checks token use.

## API gaps by backend module

Nothing was changed in `morep-be`. Each gap is held behind a flag, shown as "Not available yet", or worked around in
the browser; details per screen in `api-gaps.md`.

### users, roles, platform (auth)

- No `GET /users/me` (name, email, role names): the name comes from `/users/options?ids=<sub>`, the persona is inferred
  from grants (F-06, F-07).
- No companies per user or company switch (CAP-27).
- No separation-of-duties rules or exception requests (SET.2.1, AT-13); no approval limits or delegations per person
  (INBOX.1 "Your authority", INBOX.2).
- No `createdBy`/`updatedBy` names on documents for "status · who · date" lines and "Who confirmed" steps.

### documents (core)

- `/documents/:doctype/page` filters only by name and docstatus: no status, date, party or sum filters, so homes,
  "arriving today", maintenance due and similar lists read more and filter in the browser.
- No global record search (`/search`), no notifications or inbox count.
- No general approvals/workflow API for Material Requests, inbox samples, timesheets, or journals (INBOX.\*, P2P.1.2,
  PRJ.1.2, R2R.2.1). Purchase Orders have their own request-approval/approve/reject actions; these do not define the
  Material Request approval or return workflow. The inbox lists draft Sales Orders and labels their actual submit as
  Submit.
- No PDF preview or send by e-mail/portal (O2C.1.1, O2C.3.2, P2P.2.4).
- No request id on errors (references are made in the browser, F-11) and no rule code on 400 business-rule errors
  (the blocked banner has no "BR-…" line).
- No activity log per document (P2P.4.3).

### company and setup

- No setup progress or default tax templates on the company (SET.1.1).
- No settings areas with owners (SET.4.2); no import/export for setup records (SET.5.1).

### buying

- No purchase request approval, return destination/status/reason/resubmission contract, or budget check
  (P2P.1.1/1.2, CAP-05/10).
- No per-item quote comparison (P2P.2.2), no supplier summary (score, open orders, bank verification, last paid;
  P2P.2.3), no supplier bank-change verification (P2P.6.1).

### selling

- No customer balance ("owing now"), no stock promise per line, no customer PO number or ship-to on the order.
- No readiness check per dispatch or multi-dispatch invoicing (O2C.3.1); no restock warehouse or return delivery
  note on returns (O2C.5.1).
- No CRM or support module (CRM.1.1, SUP.1.1).

### stock

- Purchase receipt rows: no rejected quantity or warehouse, no photo; no packing slip or carrier fields.
- No blind count, bins or variance approval (INV.2.1); stock ledger cannot filter by batch (INV.4.1).
- Purchase order list rows carry no due date (P2P.3.1).

### stock-operations

- Delivery note: no carrier, driver or departure time; pick list and delivery note rows give only item-row ids, not
  the sales order or pick list they came from.
- No bins or serial scan log on picks; no accepted quantity or reject reason on inspections; no non-conformance
  document (QA.1.2).

### accounts

- No invoice intake by e-mail/upload with AI reading and confidence (P2P.4.1), no three-way match, tolerance or
  invoice approval (P2P.4.2).
- No dunning (O2C.4.1); no currency on `/accounts/receivable` rows.
- No bank matching rules or suggestion reasons, no statement balance summary (R2R.1.1).
- No journal approval or auto-reversal (R2R.2.1); period close checklist (R2R.3.1) and variance trace (R2R.4.1) are
  shells.
- No payment runs with approval (P2P.5.x).

### assets

- Asset list rows carry no cost (one read per visible row); no register totals; post-depreciation returns no posted
  total.
- No labour on repairs; no link from a reported stop (Downtime Entry) to a repair, or from a workstation to an asset
  (F-26).

### manufacturing

- Work orders carry ids, not names, of their sales order or plan; no substitute item action.
- Job cards: no operator, no scrap quantity, no pause or override; downtime entries: no photo or assignee.

### projects

- No milestones to bill, no task assignee or planned hours, no timesheet return with a note or approval step.
- No receipt reading or expense policy rules on expense claims.

### reports

- No report catalogue (`/reports`): 11 reports exist (7 accounts, 4 stock) against 194 in the design.
- No natural-language "Ask a question", no saved views, export, schedule or drill-down; no report codes.

## Open items

- The `fe-foundation` tag exists locally only: its push was refused and, as briefed, not retried another way.
- Code Connect could not be published (Figma plan); the mapping is in `code-connect.md`.
- Visual differences still open per package are listed in `reports/<package>.md` (most: held-back parts and real API
  columns where the design shows sample ones).
- The manufacturing package agent left a dev pair it had started on ports 3160 and 5260 running; it was not stopped
  from here.
