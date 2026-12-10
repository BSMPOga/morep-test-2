# Package report: assets

Branch `fe/assets`, from `fe-foundation`. Ports: dev 3140 / 5240, e2e 3340 / 5440.

| Code      | Node    | Status | Notes                                                                                                                                                                                |
| --------- | ------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FA.1.1    | 26:5    | done   | `AssetRegister.vue`: paged register, cost/book value/status chip, net book value and "in use" count above the table.                                                                 |
| FA.1.2    | 26:282  | done   | `AssetNew.vue` (orange). From a supplier invoice (`makeFrom`), edit category/location/date/cost, save + submit. Finance books held behind `assetFinanceBooks`.                       |
| FA.1.3    | 26:518  | done   | `Depreciation.vue`: date, `POST /assets/post-depreciation`, success banner, per-asset failures as blocked banners.                                                                   |
| FA.2.1    | 26:692  | done   | `RepairNew.vue`: log a pending repair (asset, date, what failed, one stock part, capitalise); `?repair=` shows "In progress" with Complete repair. Labour row behind `repairLabour`. |
| FA.2.2    | 26:866  | done   | `AssetDispose.vue`: sell (sales invoice with the asset on its row) or scrap (`scrap` action). Rule block shows PT-03 banner with "Post depreciation first".                          |
| MNT.1.1   | 26:2355 | done   | `MaintenancePlan.vue`: open logs overdue or due this week, with task and assignee; Start button on the first.                                                                        |
| MNT.1.2   | 26:2574 | done   | `MaintenanceVisit.vue`: complete a log (date, what was done), submit, show next due date and Next task.                                                                              |
| PHONE.7.2 | 20:7462 | done   | `StopFix.vue`: a pending repair as a stop; Back in use completes and submits it. Primary also repeated at the bottom on phone.                                                       |

Counts: done 8, shell 0, blocked 0.

## Flags added

- `assetFinanceBooks` (FA.1.2, CAP-59): finance books note under More details.
- `repairLabour` (FA.2.1): labour hours row (API has no field).

## API gaps

See `api-gaps.md` section `## assets`.

## Component requests

None filed. Notes: `MKeyValue` is two equal columns (Figma uses a narrow label column); `JobPage` has no phone layout with the primary at the bottom and no status chip beside a long title, so PHONE.7.2 repeats the primary in a `md:hidden` footer.

## Visual differences still open

- Register: title chip and subtitle sit on a line below the title (ListPage has no status slot); table is not inside a "Register" card.
- Key/value cards use two equal columns.
- Phone stop: bottom button is not pinned to the viewport bottom when the content is short.
- Figma screens were compared from screenshots only; annotation frames were not read (time).

## Notes

- Local dev data: the dev database already held assets, repairs and maintenance, so screens were checked against it; screenshots are not committed.
- The Asset record link (`/app/r/Asset/:name`) belongs to another package; links to it are in place.

## Escalations

None.
