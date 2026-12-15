# Buying report

Branch `fe/buying`. Components in `src/screens/buying/` (RequestNew, MyRequests, ReadyToOrder, QuotesCompare, PurchaseOrderNew, PurchaseOrderDetail, SupplierCreditNew), `buying.api.ts`, `routes.ts`. E2E `e2e/buying-morep.spec.ts` passes on the real API.

| Code                       | Node     | Status | Notes                                                                                                                    |
| -------------------------- | -------- | ------ | ------------------------------------------------------------------------------------------------------------------------ |
| P2P.1.1 default            | 10:5     | done   | Orange: held back behind flags (CAP-05, CAP-10).                                                                         |
| P2P.1.2 default            | 10:372   | shell  | Red: explicit unavailable state; the API has no request approve/reject/return workflow, routing, or budget contract.     |
| P2P.1.3 default            | 10:626   | shell  | Red: explicit unavailable state; submission does not mean approved and no approval status or next-stage contract exists. |
| P2P.1.1 empty              | 10:846   | done   | Orange: held back behind flags (CAP-05, CAP-10).                                                                         |
| P2P.1.1 loading            | 10:1093  | done   | Orange: held back behind flags (CAP-05).                                                                                 |
| P2P.1.1 partially filled   | 10:1319  | done   | Orange: held back behind flags (CAP-05, CAP-10).                                                                         |
| P2P.1.1 validation error   | 10:1603  | done   | Orange: held back behind flags (CAP-05, CAP-10).                                                                         |
| P2P.1.1 blocked by rule    | 10:1898  | shell  | Red: shown only as a state of the shared route (blocked banner on 400, success bar after save); no separate build.       |
| P2P.1.1 waiting on someone | 10:2234  | shell  | Red: shown only as a state of the shared route (blocked banner on 400, success bar after save); no separate build.       |
| P2P.1.1 success            | 10:2566  | shell  | Red: shown only as a state of the shared route (blocked banner on 400, success bar after save); no separate build.       |
| P2P.1.1 offline, queued    | 10:2898  | done   | Queued sending not built: flag offlineQueue exists but no queue (CAP-26).                                                |
| P2P.2.1 default            | 11:1707  | done   | Green, real API.                                                                                                         |
| P2P.2.2 default            | 11:1993  | done   | Orange: held back behind flags (CAP-32).                                                                                 |
| P2P.2.3 default            | 11:2275  | done   | Orange: held back behind flags (CAP-32, CAP-18).                                                                         |
| P2P.2.4 default            | 11:2604  | done   | Orange: held back behind flags (CAP-01, CAP-63).                                                                         |
| P2P.2.3 empty              | 11:2822  | done   | Orange: held back behind flags (CAP-32, CAP-18).                                                                         |
| P2P.2.3 loading            | 11:3077  | done   | Orange: held back behind flags (CAP-32).                                                                                 |
| P2P.2.3 partially filled   | 11:3311  | done   | Orange: held back behind flags (CAP-32, CAP-18).                                                                         |
| P2P.2.3 validation error   | 11:3586  | shell  | Red: shown only as a state of the shared route (blocked banner on 400, success bar after save); no separate build.       |
| P2P.2.3 blocked by rule    | 11:3891  | shell  | Red: shown only as a state of the shared route (blocked banner on 400, success bar after save); no separate build.       |
| P2P.2.3 waiting on someone | 11:4225  | done   | Orange: held back behind flags (CAP-06, CAP-32, CAP-18).                                                                 |
| P2P.2.3 success            | 11:4555  | done   | Orange: held back behind flags (CAP-32, CAP-18, CAP-10).                                                                 |
| P2P.2.3 offline, queued    | 11:4887  | done   | Queued sending not built: flag offlineQueue exists but no queue (CAP-26).                                                |
| P2P.6.1 default            | 13:10051 | shell  | Red: placeholder kept, no code.                                                                                          |
| P2P.6.1 validation error   | 13:10319 | shell  | Red: placeholder kept, no code.                                                                                          |
| P2P.6.1 blocked by rule    | 13:10551 | shell  | Red: placeholder kept, no code.                                                                                          |
| P2P.6.1 success            | 13:10826 | shell  | Red: placeholder kept, no code.                                                                                          |
| P2P.7.2 default            | 13:11330 | done   | Green, real API.                                                                                                         |
| PHONE.3.1 default          | 20:5549  | done   | Orange: held back behind flags (CAP-05).                                                                                 |
| PHONE.3.2 default          | 20:5670  | done   | Orange: held back behind flags (CAP-05, CAP-09).                                                                         |

Counts: done 19, shell 11, blocked 0.

## Flags added

`quoteCompare` (side-by-side lines, CAP-32), `supplierScore` (supplier score and bank check, CAP-18), `requestApproval` (request approval and budget check, CAP-05/10), `sendToSupplier` (e-mail and portal send, CAP-01/63).

## API gaps

See `api-gaps.md`, section buying.
The My Requests screen can submit and list Material Requests, but its API contract has no requester filter or creator field, so requester-only list scoping cannot be verified. Approval and send-back remain unavailable as recorded in `api-gaps.md`.

## Component requests

See `component-requests.md`, section buying.

## Visual differences still open

- Purchase order: the Item picker is narrower than designed; Figma shows a read-only lines table with Last paid, the build has editable rows.
- Supplier card (score, open POs) and Preview PDF are not shown (held back).
- Only 11:2275 was compared with a cached Figma PNG; the others were checked in the browser only (no cached PNGs).
- Phone screens (PHONE.3.1, 3.2) reuse the responsive components; not screenshotted at 390 px.

## Escalations / notes

- Postgres and Redis were down at start; started with pg_ctlcluster and redis-server.
- Red screens left as placeholders: approve a request, request approved, supplier bank change.
- `pnpm test`: 3 auth-views tests failed once in the full run (timing under load) and pass alone; none touch buying.
