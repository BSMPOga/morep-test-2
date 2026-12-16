# Report: stock package

Branch `fe/stock`. Routes in `src/screens/stock/routes.ts`; API helpers in `stock.api.ts`; e2e `e2e/stock-morep.spec.ts` (passes on the real API, ports 3350/5450).

One route and one component per flow step. The other Figma frames of a step are the same component in a different state (loading, empty, validation, blocked by rule, waiting, success, denied, error come from `layouts/states.ts`), and the phone frames are the same component under 768 px.

## Screens

| Code                | Node                                                                            | Route                         | Component     | Status | Notes                                                                            |
| ------------------- | ------------------------------------------------------------------------------- | ----------------------------- | ------------- | ------ | -------------------------------------------------------------------------------- |
| P2P.3.1             | 12:3525                                                                         | /app/stock/arriving           | ArrivingToday | done   | Open purchase orders by due date; "Late N days" computed; no gate or time window |
| P2P.3.2 default     | 12:3796                                                                         | /app/stock/receive/:orderId   | ReceiveGoods  | done   | Makes the receipt from the order with counted qty; confirm submits; save = draft |
| P2P.3.2 variants    | 12:4289, 12:4532, 12:4760, 12:5313, 12:5611, 12:5905, 12:6201                   | same                          | ReceiveGoods  | done   | State variants of the same step (rule block, validation, partial, ...)           |
| P2P.3.2 red variant | 12:5051                                                                         | same                          | ReceiveGoods  | shell  | Red state frame: only the shared component's states                              |
| P2P.3.3             | 12:4087                                                                         | /app/stock/goods-received/:id | GoodsReceived | done   | Print labels not built (no API)                                                  |
| P2P.7.1             | 13:11108                                                                        | /app/stock/returns/new        | ReturnGoods   | done   | Return made from the receipt; reason in remarks                                  |
| INV.1.1 list        | -                                                                               | /app/stock/move               | MoveStockList | done   | Inventory transaction table backed by `/stock/ledger`                            |
| INV.1.1             | 16:5, 16:283, 16:489, 16:697, 16:943, 16:1177, 16:1693                          | /app/stock/move/new           | MoveStock     | done   | Material Transfer stock entry; available qty from `/stock/balance`               |
| INV.1.1 variants    | 16:1436 (red), 16:1950 (orange)                                                 | same                          | MoveStock     | shell  | State frames not built beyond the shared states                                  |
| INV.2.1             | 16:2210, 16:2471, 16:2679, 16:2886, 16:3144, 16:3898, 16:4165                   | /app/stock/count              | CountStock    | done   | Stock reconciliation; blind count and approval behind `countReview`              |
| INV.2.1 red         | 16:3364, 16:3633                                                                | same                          | CountStock    | shell  | Red state frames                                                                 |
| INV.3.1             | 16:4435                                                                         | /app/stock/reorder            | placeholder   | shell  | Red: no code, "Not available yet"                                                |
| INV.4.1             | 16:4695                                                                         | /app/stock/trace              | TraceBatch    | done   | Item ledger filtered by batch; CSV export                                        |
| INV.4.2             | 16:4923                                                                         | /app/stock/valuation-updates  | placeholder   | shell  | Red: no code                                                                     |
| PHONE.1.1           | 20:3591                                                                         | /app/stock/receive            | ScanToReceive | done   | Typed PO number; camera scanner is a component request                           |
| PHONE.1.2           | 20:3674, 20:3857, 20:3944, 20:4035, 20:4138, 20:4244, 20:4354, 20:4464, 20:4572 | /app/stock/receive/:orderId   | ReceiveGoods  | done   | Same component, phone layout (cards, sticky Confirm)                             |
| PHONE.1.3           | 20:3777                                                                         | /app/stock/goods-received/:id | GoodsReceived | done   |                                                                                  |
| PHONE.2.1           | 20:4689, 20:4784, 20:4868, 20:4955, 20:5048, 20:5348, 20:5446                   | /app/stock/count              | CountStock    | done   | Same component, phone layout                                                     |
| PHONE.2.1 red       | 20:5148, 20:5248                                                                | same                          | CountStock    | shell  | Red state frames                                                                 |

Counts (53 frames): done 40, shell 13, blocked 0.

## Flags added (`src/shared/flags.ts`)

`receiveRejected` (CAP-04), `damagePhoto` (CAP-28), `countReview` (CAP-04, CAP-05). All off by default.

## API gaps, component requests

See the `## stock` sections of `api-gaps.md` and `component-requests.md`.

## Visual differences still open

- Only the default frame of each step was compared with its Figma PNG. The subtitle line on P2P.3.1 (warehouse and gate) is not shown (no data).
- Phone frames: app bar and tab bar are the shell's; line cards differ slightly from Figma (no per-line scan check marks).
- Item names show what the API returns (a code in the seed data).

## Escalations

- Postgres was down at the start (stale pid) and was started with `pg_ctlcluster 16 main start`; Redis was up when checked.
- `pnpm test` once failed three `auth-views.spec.ts` tests on timeouts while other agents loaded the machine; the file passes alone.
- The `figma-design-to-code` skill was not available; screens were built from screenshots only (no `get_design_context`), cached as PNGs in `figma-cache`.
