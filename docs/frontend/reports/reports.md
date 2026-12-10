# Reports package report

| Code                              | Node   | Status | Notes                                                                                                                                                                                                                                              |
| --------------------------------- | ------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REP.1.1 Find a report by question | 30:5   | done   | Catalogue of the 11 real reports (accounts 7, stock 4) grouped by question; search box narrows it; "Ask a question" behind `askQuestion`; Primary "Open Stock Balance".                                                                            |
| REP.1.2 Run a report              | 30:265 | done   | `/app/reports/:slug` runs any of the 11 on the real API (`/accounts/*`, `/stock/*`) with filters, metric tiles, table in a Result card; states loading/empty/error/denied via `useLoad` and `ReportPage`. Export / Save view behind `reportShare`. |
| REP.1.3 Ask a question in words   | 30:475 | shell  | Red: placeholder left (route `/app/reports/ask` unclaimed).                                                                                                                                                                                        |

Flags added: `reportShare` (export, save view; CAP-60/CAP-02). `askQuestion` pre-existing, used on REP.1.1.
API gaps: see `## reports` in `api-gaps.md`. Component requests: none (the design's report-code chip beside the title has no slot in `MPageHeader`; dropped).
Visual differences open: design shows 3 sample warehouse rows with item names and a "Filters" button / "Save view" primary; build shows inline filters, metric tiles and the API's real columns (wide reports scroll horizontally). Design's catalogue has 194 reports and "Most used"; build lists the 11 real ones.
Checks: `pnpm check` green; `pnpm test` green apart from `auth-views.spec.ts` timing out under load (passes alone); e2e `reports-morep.spec.ts` 2/2 on ports 3410/5510.
Escalations: none.
