# Report: selling

Branch `fe/selling`. Routes in `src/screens/selling/routes.ts`; screens `QuoteNew`, `OrderNew`, `OrderConfirmed`, `ReadyToInvoice`, `InvoiceNew`, `ReturnNew`, `CreditIssued`; shared `LinesEditor`, `LinesTable`, `selling.api.ts`. e2e: `e2e/selling-morep.spec.ts` (quote to order to invoice to credit note on the real API) passes.

Screens of one flow step with several states are one route and one component; the state comes from data (`JobPage` states: loading, validation, blocked by the API's rule, waiting on approval, offline, success).

| Code               | Node    | Status | Notes                                                                                                                                                                         |
| ------------------ | ------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O2C.1.1            | 14:5    | done   | New / draft = form, sent = read view with "Turn into sales order". Customer card: credit limit and payment terms only (gap: owing now).                                       |
| O2C.1.2            | 14:309  | done   | Form: customer, deliver by, More details (ship from warehouse), lines. Stock promise column left out (gap). Quote lines carry `quotationItemId` so the quote becomes Ordered. |
| O2C.1.3            | 14:666  | done   | "Where it is" timeline from order status and delivery date; adds "Invoice this order".                                                                                        |
| O2C.1.2 empty      | 14:876  | done   | New order form with no data.                                                                                                                                                  |
| O2C.1.2 loading    | 14:1127 | done   | `JobPage` skeleton while the draft loads.                                                                                                                                     |
| O2C.1.2 partial    | 14:1357 | done   | A saved draft re-opens with `?id=`.                                                                                                                                           |
| O2C.1.2 validation | 14:1700 | done   | Red in the inventory; 422 field errors show under their fields on the shared route.                                                                                           |
| O2C.1.2 blocked    | 14:1974 | done   | Confirm refused by the API (credit limit, approval needed) shows the PT-03 banner with the API's message and "Ask for approval".                                              |
| O2C.1.2 waiting    | 14:2330 | done   | Red in the inventory; real `request-approval` sets Pending Approval and the screen shows the waiting banner; a manager sees "Approve order".                                  |
| O2C.1.2 success    | 14:2684 | done   | Confirm goes to the confirmed screen (14:666).                                                                                                                                |
| O2C.1.2 offline    | 14:3037 | done   | `JobPage` offline state; no queueing (CAP-26 held back).                                                                                                                      |
| O2C.3.1            | 15:3160 | done   | Delivery notes with status "To Bill"; "Ready?" column held back (CAP-58). One dispatch per invoice.                                                                           |
| O2C.3.2            | 15:3406 | done   | Draft invoice from a dispatch or order; "Send invoice" submits. Preview PDF absent (gap).                                                                                     |
| O2C.3.2 empty      | 15:3638 | done   | No `?id`: empty state pointing to Ready to invoice.                                                                                                                           |
| O2C.3.2 loading    | 15:3853 | done   | Skeleton.                                                                                                                                                                     |
| O2C.3.2 partial    | 15:4072 | done   | Draft shown as loaded.                                                                                                                                                        |
| O2C.3.2 validation | 15:4302 | done   | API 422 shown by `JobPage`.                                                                                                                                                   |
| O2C.3.2 blocked    | 15:4536 | shell  | Red. A 400 on submit shows the generic blocked banner; "Ask for an override" has no API.                                                                                      |
| O2C.3.2 waiting    | 15:4777 | shell  | Red; no override workflow in the API.                                                                                                                                         |
| O2C.3.2 success    | 15:5014 | done   | `NextStepBar` after submit, with "Collect payment".                                                                                                                           |
| O2C.3.2 offline    | 15:5253 | done   | `JobPage` offline state.                                                                                                                                                      |
| O2C.5.1            | 15:6749 | done   | Green. Pick the invoice, quantities back, credit note made and submitted.                                                                                                     |
| O2C.5.2            | 15:6969 | done   | Green. Credit applied and what is still owed on the invoice.                                                                                                                  |
| O2C.6.1            | 15:7146 | done   | Same order screen; currency follows the customer/company. Company switching held back (flag `companySwitch`, CAP-27).                                                         |
| CRM.1.1            | 26:1919 | shell  | Red; placeholder kept.                                                                                                                                                        |
| SUP.1.1            | 26:2161 | shell  | Red; placeholder kept.                                                                                                                                                        |

Counts: done 22, shell 4, blocked 0.

## Flags added

None.

## API gaps

See `api-gaps.md`, section `## selling`.

## Component requests

None.

## Visual differences still open

- Compared by eye with the Figma PNGs for 14:5, 14:309, 14:666, 15:3160, 15:6969. No pixel diff was run.
- 14:309: no Customer PO, Ship to or stock promise column; Approval route shows two steps only.
- 15:3160: no "Ready?" column. 15:3406: lines table added, "More details" paragraph not built. 15:6749: no "Restock to" column.
- The state screens (validation, offline, loading, empty) were not screenshotted against their Figma frames.

## Notes for the coordinator

- Vite 8 with Tailwind 3 did not pick up classes of newly created files until the dev server was restarted.
- `createDocument` makes an empty draft on the server, so the forms create it on the first save, not on open.
- A seeded invoice in the shared dev database (ACC-SINV-2026-00007) got a credit note while I probed the API.
- The worktree started from `main` (README only); I created `fe/selling` from tag `fe-foundation`.
