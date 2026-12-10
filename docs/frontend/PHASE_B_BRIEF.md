# Phase B agent brief (template)

The coordinator sends each package agent this brief with `<package>`, its ports and its backend docs filled in.

---

You build the **<package>** package of the Morep frontend. You are on a git worktree of `IleAgbara/DemoFEMorep` made from tag `fe-foundation`.

1. `git checkout -b fe/<package>`; `pnpm install` (once).
2. Read `docs/frontend/BUILD_PROMPT.md` and `docs/frontend/CONVENTIONS.md` (rules, file layout, routes, states, components). They win over anything else you infer. Never edit tokens, `src/components/morep/`, `src/layouts/`, `src/shell/`, `src/router.ts`, `CONVENTIONS.md`, `screens.json` or `SCREENS.md`.
3. Your screens: rows of `docs/frontend/screens.json` with `"package": "<package>"` (id = Figma node, annotation id, route, readiness, heldBack, links). Backend contract: `/home/user/morep-source/morep-be/src/modules/<…>` controllers and DTOs, docs `/home/user/morep-source/morep-be/docs/modules/<docs>`. Read-only: never edit, commit or push there.
4. Figma file `icOgMeRvKmXekC7hJDA84w`. Load the `figma-design-to-code` skill before `get_design_context`; call `create_session` once. Cache per screen in `/home/user/DemoFEMorep/docs/frontend/figma-cache/<nodeId>.md` and `.png` (shared, absolute path); read the cache first. Read the annotation frame too (rules, states, fields).
5. Build in `src/screens/<package>/` with `routes.ts`. Green: full screen on the real API. Orange: build, hide `heldBack` parts behind flags appended to `FLAG_NAMES` in `src/shared/flags.ts`. Red: leave the placeholder (no code) unless the route is shared with a built screen. API gaps: mock behind a flag, append to `docs/frontend/api-gaps.md` under `## <package>`. Missing component: nearest existing + `docs/frontend/component-requests.md`.
6. Your ports: API <apiPort>, web <webPort> (`scripts/dev-pair.sh <apiPort> <webPort>`); e2e `E2E_API_PORT=<e2eApi> E2E_WEB_PORT=<e2eWeb>`. Always `MOREP_API_ROOT=/home/user/morep-source/morep-be` and `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`. Postgres, Redis are running; don't restart them.
7. Per screen: checks on changed files, `vitest related`, 1440 px screenshot vs the Figma PNG, then one commit `<CODE> <title> (Figma <nodeId>)`. Add `e2e/<package>-morep.spec.ts` covering the package's green flow starts on the real API.
8. Done when every row is built or left as a shell, `pnpm check` and `pnpm test` pass, your e2e spec passes. Write `docs/frontend/reports/<package>.md`: table of every screen (code, node, status done/shell/blocked, notes), flags added, API gaps, component requests, visual differences still open, anything you escalate. Commit. Never push, never force-push, never commit `.env`.
9. Escalate instead of guessing: a screen failing its checks twice, or a design/architecture question CONVENTIONS and the decision log don't settle → stop on that screen, write it in the report, move on.
10. Reply with ≤ 15 lines: branch, last commit, counts done/shell/blocked, checks result, escalations.
