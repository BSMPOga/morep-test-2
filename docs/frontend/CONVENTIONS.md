# Frontend conventions (locked at `fe-foundation`)

Read this with `BUILD_PROMPT.md`. Module agents follow it and never edit it, the tokens, `src/components/morep/`, `src/layouts/` or `src/shell/`.

## Where things live

| Path                                                            | What                                                                              | Who edits            |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------- | -------------------- |
| `src/styles/tokens.css`, `tailwind.config.js`                   | Morep tokens (Figma variables) as CSS vars + Tailwind theme                       | coordinator          |
| `src/components/morep/`                                         | Component library; import from `components/morep` (barrel `index.ts`)             | coordinator          |
| `src/layouts/`                                                  | Shell (`AppShell.vue`), page patterns, `states.ts`                                | coordinator          |
| `src/shell/`                                                    | Menu tree, personas, Go to, `/app` routes, `screen-routes.ts` (generated)         | coordinator          |
| `src/screens/<package>/`                                        | One folder per Phase B package: screens, `routes.ts`, `<package>.api.ts`, specs   | that package's agent |
| `src/shared/flags.ts`                                           | Feature flags; packages may **append** flag names at the end of `FLAG_NAMES`      | anyone, append only  |
| `src/api/client.ts`, `src/shared/*.ts`, `src/modules/*/…api.ts` | Imported API client, zod schemas and calculations. Reuse; never delete or rewrite | read-only for agents |
| `src/desk/`, `src/pages/`                                       | The classic desk (kept at `/desk`, Avatar → Advanced)                             | do not touch         |
| `docs/frontend/reports/<package>.md`                            | The agent's report                                                                | that agent           |
| `docs/frontend/api-gaps.md`, `component-requests.md`            | Logs: append a section headed `## <package>`                                      | append only          |

## Routes

- URLs follow IA.5: `/app/<module>/<job>`; records `/app/r/<doctype>/<name>`. The route of each Figma screen is in `docs/frontend/screens.json` (`route`) and `src/shell/screen-routes.ts`. Use exactly that path.
- A package exports its routes from `src/screens/<package>/routes.ts`:
  ```ts
  import type { RouteRecordRaw } from "vue-router";
  export const routes: RouteRecordRaw[] = [
  	{
  		path: "buying/purchase-orders/new",
  		component: () => import("./PurchaseOrderNew.vue"),
  		meta: { title: "New purchase order" },
  	},
  ];
  ```
  Paths are relative to `/app` (no leading slash). They are picked up automatically (`import.meta.glob`); never edit `src/router.ts` or `src/shell/routes.ts`. A path a package claims replaces the "Not available yet" placeholder.
- Screens for several states of one flow step are **one route and one component**; the state comes from data (and, for review only, from `?state=` handled by the screen if useful).
- `meta.title` sets the breadcrumb and the phone top bar title.

## Page anatomy (Figma page 04)

- Job screen = `layouts/JobPage.vue` (PT-01): title, status chip slot, actions slot with **exactly one** `variant="primary"` button, last on the right (D-11); secondaries before it; `chain` (PT-11); `status-line` "status · who · date with year, 24 h" (D-12, use `statusLine()` from `shared/format.ts`); main slot; `#side` slot (360 px).
- List = `layouts/ListPage.vue` (PT-14): 36 px rows (D-04), status column via `#cell-status` slot with `MStatusChip`, paging with the API's `total`.
- After a step succeeds: `layouts/NextStepBar.vue` with the next document's job (PT-06/PT-11).
- Inbox = `layouts/InboxPage.vue` + `MInboxCard` with Secondary "Approve" (D-11).
- Report = `layouts/ReportPage.vue` + `MMetricTile` (PT-18).
- Red screen = no component of your own: leave the placeholder, or if the route is shared with a built screen, render `JobPage` with `state="unavailable"`. No API calls.

## States (D-22)

The 9 states: default, empty, loading, partially filled, validation error, blocked by rule, waiting on someone, success, offline queued; plus denied and not available. Use `layouts/states.ts`:

- `useLoad(fn, isEmpty)` → `{ data, state, failure, reload }` for what a screen shows.
- `useAction(fn)` → `{ run, pending, failure, fieldError(field) }` for save/submit/approve. Put `fieldError("supplier")` on the matching `MField :error`.
- API → state: 422 validation (field errors under their fields), 400 blocked by a business rule (PT-03 banner, message as the API wrote it), 403 denied, 404 empty, network down offline, else system error with a reference (PT-19).
- Loading = skeletons (PT-09), never spinners on a whole page.

## Components

- Buttons: `MButton` (`variant` primary | secondary | tertiary | destructive; default secondary). `to` renders a link.
- Fields: wrap every control in `MField v-slot="f"` and pass `:id="f.id" :described-by="f.describedBy" :invalid="f.invalid"`. Controls: `MInput` (kind text/amount/quantity/search/scan/email/password), `MDateInput` (shows "11 Dec 2026", model is ISO `yyyy-mm-dd`), `MSelect`, `MTextarea`, `MCheckbox`, `MLinkField` (a setup record by id, server search), `MCombobox`.
- `MField` has one root, so layout classes go straight on it (`<MField class="w-40">`).
- Tables: `MTable` for lists (`wrap: true` on a column lets a cell wrap; selected rows are tinted). Editable document lines use `MLinesTable` (v-model lines, `cell-<key>` slot for an `MLinkField`, field errors from 422 `items.<i>.<key>`).
- Phone: put the phone Primary in `JobPage`'s `footer` slot; it is pinned above the tab bar below 768 px. Scanning uses `MScanPanel` (camera on tap, typing always offered).
- Status: `MStatusChip` tones neutral/info/success/warning/danger/waiting. Computed statuses are chips, never inputs.
- Money and numbers: `formatMoney(value, currency)` and `formatNumber` from `shared/format.ts`; amounts in tables are `kind: "number"` (right-aligned, tabular). Codes (`PO-2026-00142`) use `kind: "code"`.
- Dates: always day month year with the year (D-25): `formatDate`, `formatDateTime`. Times 24 h.
- Overlays: `MDialog` (confirm consequences, PT-17), `showToast()` (with undo), `MBottomSheet` (phone). Elevation only on overlays (D-26); cards are flat.
- Icons: `MIcon name=…` from the 45 in `icons.ts`. No other icon sets in screens.
- Missing a component? Use the nearest one and log it in `component-requests.md`. Never create shared components in a package.

## Styling rules (checked by `src/desk/tokens.spec.ts`)

- Tailwind classes from the Morep theme only: colours `surface-0/100, ink, muted, line, line-strong, brand(-strong,-tint), navy, success/warning/danger(-tint), scrim`; text `text-display/title/heading/body/body-list/label/caption/code`; radius `rounded-sm/md/lg`; heights `h-control, h-list-row, h-table-row, h-touch`; widths `w-rail, w-menu, w-side, w-tab`, `max-w-content`; spacing on the 4 px grid (`gap-1/2/4/8`, `p-4/8`).
- No hex colours, no `[12px]`-style arbitrary values, no inline `style` for colour, size or spacing in `src/screens`, `src/layouts`, `src/components/morep`.
- Font is Poppins only (D-03); no monospace — codes use `text-code`.

## Data and API

- Call the API only through `apiRequest` (`src/api/client.ts`) and the existing `src/modules/*/*.api.ts` helpers (`pageDocuments`, `getDocument`, `saveDraft`, `submitDocument`, `documentAction`, `makeFrom`, `searchOptions`, …). New calls go in `src/screens/<package>/<package>.api.ts`.
- Validate with the zod schemas in `src/shared/*.ts` before sending, then show the server's 422 field errors.
- Permissions: `can(resource, action)` from `src/modules/access/access.ts` hides or disables controls; the API enforces. Hide what the person can't read (G6); disable with a reason what they can read but not do.
- API gaps (green screen needs an endpoint or field that doesn't exist): add a flag, mock behind it, log in `api-gaps.md` with screen, endpoint, fields.

## Commits and checks

- One commit per screen: `<CODE> <title> (Figma <nodeId>)`, e.g. `P2P.2.3 Create purchase order (Figma 11:2275)`.
- Per screen: `npx vue-tsc --noEmit`, `npx eslint <changed .ts>`, `npx prettier --check <changed>`, `npx vitest related <changed> --run`; then a 1440 px Playwright screenshot compared with `docs/frontend/figma-cache/<nodeId>.png`.
- Per package, before reporting: `pnpm check`, `pnpm test`, and the package's e2e spec.
- Do not edit `screens.json` or `SCREENS.md` (parallel edits conflict). List each screen with its status (`done`, `shell`, `blocked`) in your report; the coordinator applies it with `scripts/set-status.py`.

## Dev helpers

- `/app/dev/components` and `/app/dev/patterns` show every component and the 9 states.
- Pin a persona: `localStorage["morep.persona"] = "emily"`. Flags: `?flags=homeSampleTiles,inbox`.
- Local API: `VITE_API_BASE_URL=http://localhost:3000 npx vite`. Seed login `tec@usemorney.com` / `great@kali` (local only).
- Parallel work: start your own API + web pair with `scripts/dev-pair.sh <apiPort> <webPort>` (each agent gets its own ports), then `WEB=http://localhost:<webPort> API=http://localhost:<apiPort> node scripts/shot.mjs <outDir> 1440 900 /app/<route>` for the Playwright side of the visual compare. Set `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` where Playwright's own browser is missing.
- e2e on your own ports: `E2E_API_PORT=<a> E2E_WEB_PORT=<b> MOREP_API_ROOT=/home/user/morep-source/morep-be npx playwright test e2e/<package>.spec.ts --trace off`.
