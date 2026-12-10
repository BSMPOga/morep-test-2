# Setup package report

Branch `fe/setup`. Ports: dev 3110/5210, e2e 3310/5410.

| Code    | Node    | Status | Notes                                                                                                                                                  |
| ------- | ------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SET.1.1 | 27:5    | done   | Orange. Real: currency, tax number, contact (GET/PUT /company, zod `companySchema`). Step chip and tax templates behind `setupWizard`.                 |
| SET.2.1 | 27:229  | done   | Orange. Real: people, roles with grants, Save access (PUT /users/:id/roles). SoD banner and Request exception behind `separationOfDuties`.             |
| SET.2.2 | 27:432  | shell  | Red, placeholder kept (no route).                                                                                                                      |
| SET.3.1 | 27:646  | shell  | Red, placeholder kept.                                                                                                                                 |
| SET.3.2 | 27:885  | shell  | Red, placeholder kept.                                                                                                                                 |
| SET.4.1 | 27:1101 | shell  | Red, placeholder kept.                                                                                                                                 |
| SET.4.2 | 27:1302 | done   | Orange. Static settings map (31 pages); Owner column behind `settingsOwners`. Primary opens the classic Company settings.                              |
| SET.5.1 | 31:804  | done   | Orange. Record types grouped by module from the masters the API serves (48, not the design's 105). Import/Export/New record behind `setupRecordTools`. |

Flags added: `setupWizard`, `separationOfDuties`, `settingsOwners`, `setupRecordTools`.

API gaps: `api-gaps.md`, section "setup". Component requests: none (SET.5.1 uses a plain table because MTable cannot render multi-line cells with links).

Visual differences open: record-type names and counts differ from the design (it lists ERPNext's 105 types); SET.2.1 shows the people list first and the person detail below once one is chosen (the design shows only the detail); the flag-on states of SET.1.1 and SET.2.1 were not compared with Figma.

Checks: `pnpm check` passes; `e2e/setup-morep.spec.ts` passes. `pnpm test`: `auth-views.spec.ts` "register: picking a country prefills its currency code" times out at 5 s on this machine and fails the same way on the `fe-foundation` tag (not caused by this package); everything else passes.

Escalations: none.
