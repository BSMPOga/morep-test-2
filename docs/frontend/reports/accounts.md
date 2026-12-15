# accounts report

Branch `fe/accounts`. One component per route; the states of a route come from data (D-22). 24 orange screens are `done`; the 32 red screens stay `shell` (placeholders, no code) because their routes are not shared with a built screen except where noted.

| Code     | Node(s)                                                                | Status | Notes                                                                                        |
| -------- | ---------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------- |
| P2P.4.1  | 12:6507                                                                | done   | `SupplierInvoices.vue`: draft Purchase Invoices, Open next                                   |
| P2P.4.2  | 12:6799, 12:7323 (empty), 12:7558 (loading), 12:7789, 12:8997, 12:9316 | done   | `MatchInvoice.vue`: edit supplier invoice no. and date, Book invoice = save + submit         |
| P2P.4.3  | 12:7113                                                                | done   | `InvoiceBooked.vue`: chain and "Where it is" from the document's own dates                   |
| O2C.4.1  | 15:5496, 15:5754 (empty)                                               | done   | `Collections.vue`: overdue by customer from `/accounts/receivable`; Record a payment         |
| R2R.1.1  | 17:5, 17:315, 17:513, 17:713, 17:1204, 17:1772, 17:2054                | done   | `BankMatching.vue`: unreconciled lines, API suggestions, confirm, statement import           |
| R2R.2.1  | 17:2344, 17:2591, 17:2788, 17:2984, 17:3229, 17:3951, 17:4201          | done   | `JournalNew.vue`: lines, balance check, save draft, post                                     |
| red rows | the other 32 `accounts` rows                                           | shell  | Left as "Not available yet"; red states of built routes (e.g. 15:6208) render from live data |

## Flags added (`src/shared/flags.ts`)

`aiInvoiceReading` (CAP-21), `threeWayMatch` (CAP-19), `dunning` (CAP-17), `bankRules` (CAP-22), `journalApproval` (CAP-57). All off by default; they only reveal held-back columns and buttons with placeholder values.

## API gaps

See `api-gaps.md`, section `## accounts`.

## Component requests

None.

## Visual differences still open

- Match: no three-way match table, "The difference" card, AI confidence, Hold or Send to Claire (held back).
- Collections: no Last contact / Next step columns or Reminder fees card unless `dunning` is on; no rows are highlighted.
- Bank matching: no bank-account title or balances line; "Why" shows amount/reference rank only; Rules behind `bankRules`.
- Journals: lines are a field grid, not a table; primary is "Post journal" (no approval API).
- Only the default Figma PNG of each route was compared (screens fetched into the figma-cache).

## Notes for the coordinator

- `e2e/shell.spec.ts` asserts Bank matching is "not available yet"; it is now built, so that assertion needs updating.
- Record a payment makes a Payment Entry draft from the oldest overdue invoice of the selected customer (or the first row) and opens `/app/r/Payment Entry/<name>`.
- Bank matching confirms only suggestions with rank at least 1 (same amount or reference) and only on the Primary click.
- Currency on Collections and Journals uses the company currency (`shell/me`).
