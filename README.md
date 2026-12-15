# DemoFEMorep

Testing out the EF

## Morep frontend

Vue 3 + TypeScript + Vite + Tailwind 3 + `frappe-ui`, imported from `BSMPOga/morep-fe-test` (`morep-fe/`) and being rebuilt to the Morep Figma redesign.
The API is the NestJS app in `BSMPOga/morep-fe-test/morep-be` (read-only). See `docs/frontend/` for the build plan, conventions and status.

```bash
pnpm install
cp .env.example .env   # VITE_API_BASE_URL, default http://localhost:3000
pnpm dev
```

Checks: `pnpm check`, `pnpm test`, `pnpm e2e` (API path from `MOREP_API_ROOT`, default `../morep-source/morep-be`).
