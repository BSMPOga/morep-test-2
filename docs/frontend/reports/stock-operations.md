# stock-operations report

Branch `fe/stock-operations`. Screens in `src/screens/stock-operations/` (`PickPage.vue`, `DispatchPage.vue`, `InspectPage.vue`, `stock-operations.api.ts`, `routes.ts`). e2e: `e2e/stock-operations-morep.spec.ts` (2 flows on the real API, passing).

## Screens

| Code      | Node    | State              | Status | Notes                                                                                                                                  |
| --------- | ------- | ------------------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| O2C.2.1   | 14:3397 | default            | done   | `/app/stock/pick/:id` (id = pick list name). Real API: loads the list, saves picked qty, submits, makes the delivery note.             |
| O2C.2.1   | 14:3938 | empty              | done   | 404 from the API shows the empty state.                                                                                                |
| O2C.2.1   | 14:4173 | loading            | done   | skeleton from `JobPage`.                                                                                                               |
| O2C.2.1   | 14:4400 | partially filled   | done   | rows show "N to go" chips, Checks card lists what is left, Pick done waits.                                                            |
| O2C.2.1   | 14:4679 | validation error   | done   | picked above to-pick is refused on the field; 422 field errors are named in the banner.                                                |
| O2C.2.1   | 14:4933 | blocked by rule    | done   | 400 from the API shown as the PT-03 banner; Short pick opens a confirm dialog, then submits what is picked.                            |
| O2C.2.1   | 14:5219 | waiting on someone | shell  | red (CAP-05): no code, state not built.                                                                                                |
| O2C.2.1   | 14:5501 | success            | done   | `NextStepBar` with "Dispatch to the customer" (delivery note made from the pick list).                                                 |
| O2C.2.1   | 14:5785 | offline, queued    | done   | orange, behind existing flag `offlineQueue`: picked qty queued in localStorage and sent on `online`; flag off shows the error state.   |
| O2C.2.2   | 14:3695 | default            | done   | `/app/stock/dispatch/:id` (id = delivery note name). Dispatch submits it; Print delivery slip opens the PDF. Carrier card behind flag. |
| QA.1.1    | 26:2743 | default            | done   | `/app/stock/quality/inspect[?id=]`; without `id` opens the oldest draft inspection. Readings typed in the page, result computed.       |
| QA.1.2    | 26:2988 | default            | shell  | red (CAP-29): placeholder kept, no code.                                                                                               |
| PHONE.8.1 | 20:7552 | default            | done   | Same route as the pick; below `md` the phone layout shows (next bin, scan card, confirm, picked so far).                               |

## Flags added

`dispatchCarrier` (appended to `FLAG_NAMES`): the Carrier, Driver, Leaves at card on the dispatch screen; the delivery note has no such fields, so the values are held in the page and not saved. Existing `offlineQueue` used for O2C.2.1 offline.

## API gaps

Logged in `docs/frontend/api-gaps.md` under `## stock-operations`: carrier/driver/departure on delivery notes; sales order and pick list of a document found by scanning recent documents; no creator in the status line; no bins or scan log (Bin = warehouse); no accepted quantity (button reads "Accept batch" not "Accept 478"); waiting-on and non-conformance (red).

## Component requests

None. Table inputs get a visually hidden `<label>`, since `MInput` does not pass `aria-label` to its input.

## Visual differences still open

- Compared against Figma by eye at 1440 px (the Figma MCP worked; PNGs for 14:3397, 14:3695, 26:2743 and 20:7552 are in the shared cache). Not yet compared: the state variants 14:3938–14:5785 and 26:2988 (no PNG fetched), which are data states of the same components.
- Pick table: Bin shows the warehouse name; Item truncates in the narrow main column (as in Figma).
- Phone header title comes from the shell (`meta.title`), not "Pick PICK-…"; the phone pick was only checked on a submitted list.
- Dispatch "Leaves at" is a date and a time box (the date input has no time).

## Escalations

None. QA.1.1 "Accept 478" count and the dispatch carrier fields need backend fields (see gaps).
