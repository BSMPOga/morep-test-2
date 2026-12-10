# Component requests

Packages log a component they needed and did not find in `src/components/morep/`; they use the nearest one meanwhile. The coordinator handles requests after every 2 merges. Append under `## <package>`: component, screen (code + node), what it must do, what was used instead.

## Handled (coordinator, after the buying … projects merges)

| Request (package)                                        | Resolution                                                                                                                                                                      | Screens to switch over (Phase C sweep)                |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `MTable` multi-line cell (setup)                         | `TableColumn.wrap: true` lets a cell wrap instead of truncating; use the `cell-<key>` slot for links.                                                                           | SET.5.1                                               |
| Editable lines table (buying, stock)                     | New `MLinesTable`: v-model lines, columns text/amount/quantity/readonly, `cell-<key>` slot (e.g. MLinkField), field errors from 422 `items.<i>.<key>`, add/remove, footer slot. | P2P.1.1, P2P.2.4, P2P.3.2, INV.1.1, INV.2.1, P2P.7.1  |
| `MField` layout classes on its root (buying)             | Already supported: `MField` has one root, so `class` falls through (e.g. `<MField class="w-40">`). Noted in CONVENTIONS.                                                        | —                                                     |
| Scanner panel (stock)                                    | New `MScanPanel`: navy panel, camera via BarcodeDetector when the browser has it, "Type the number" always available; emits `scan`.                                             | PHONE.1.1, PHONE.2.1                                  |
| Phone sticky bottom action bar (manufacturing, projects) | `JobPage`'s `footer` slot is pinned above the tab bar on phone (< 768) and static from 768 up. Put the phone Primary there.                                                     | PHONE.4.1, PHONE.5.1, PHONE.6.1, PHONE.7.1, PHONE.7.2 |
| Smaller heading on phone (projects)                      | `MPageHeader` title is `text-heading` below 768, `text-title` from 768.                                                                                                         | all phone screens (automatic)                         |
| Banner rule code line (manufacturing)                    | `JobPage` passes `failure.reference` to the blocked banner. The API sends no rule code on 400 (api-gaps.md, foundation); a screen that knows the rule may set `reference`.      | MFG.1.2, MFG.3.2, PHONE.6.1                           |
| Selected row tint (projects)                             | `MTable` tints selected rows with brand-tint.                                                                                                                                   | PRJ.2.1 (automatic)                                   |

| Fixed lines, no "#" column (sweep) | `MLinesTable` `fixed` (lines from another document: editable, not added or removed) and `numbered: false`. | CountStock, ReceiveGoods, ReturnGoods, selling ReturnNew |
| Screen's own typed form under the scanner (sweep) | `MScanPanel` `typed` slot replaces the built-in typed field. | ScanToReceive |

## Open

| Package | Component | Screen | Need | Used instead | Status |
| ------- | --------- | ------ | ---- | ------------ | ------ |
