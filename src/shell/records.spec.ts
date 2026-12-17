import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { MASTERS } from "../modules/masters/definitions";
import { DOCTYPES } from "../modules/documents/doctypes";
import { masterFor } from "../modules/masters/definitions";
import { doctypeFor } from "../modules/documents/doctypes";
import { catalogEntry } from "../screens/reports/reports.api";
import { appRoutes, placeholderPaths } from "./routes";
import { FINANCE_DOCUMENTS, FINANCE_MASTERS } from "../screens/accounts/routes";
import { MANUFACTURING_DOCUMENTS, MANUFACTURING_MASTERS } from "../screens/manufacturing/routes";
import { PROJECTS_DOCUMENTS, PROJECTS_MASTERS } from "../screens/projects/routes";
import { ASSETS_DOCUMENTS, ASSETS_MASTERS } from "../screens/assets/routes";

// Every classic record brought into the app has the definition its list and form are drawn from.
describe("classic records in the app", () => {
	it.each([...FINANCE_MASTERS, ...MANUFACTURING_MASTERS, ...PROJECTS_MASTERS, ...ASSETS_MASTERS])(
		"$doctype has a master definition",
		({ doctype }) => expect(masterFor(doctype)).toBeTruthy(),
	);
	it.each([...FINANCE_DOCUMENTS, ...MANUFACTURING_DOCUMENTS, ...PROJECTS_DOCUMENTS, ...ASSETS_DOCUMENTS])(
		"$doctype has a document definition",
		({ doctype }) => expect(doctypeFor(doctype)).toBeTruthy(),
	);
	it("every report route names a report in the catalogue", () => {
		const reports = appRoutes.filter((route) => route.meta?.report);
		expect(reports.length).toBeGreaterThan(0);
		for (const route of reports) expect(catalogEntry(String(route.meta!.report)), route.path).toBeTruthy();
	});
});

// A record link from anywhere in the app must open an app page: never the classic desk, never "Not available yet".
describe("every doctype opens an app page", () => {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [{ path: "/app", children: appRoutes }],
	});
	it.each([...new Set([...MASTERS, ...DOCTYPES].map((d) => d.doctype))])("%s", async (doctype) => {
		await router.push(`/app/r/${encodeURIComponent(doctype)}/X-1`);
		const at = router.currentRoute.value;
		expect(at.path).not.toBe("/app/home");
		expect(at.meta.notFound).toBeFalsy();
		expect(placeholderPaths().has(String(at.matched.at(-1)?.path).replace(/^\/app\//, ""))).toBe(false);
	});
});

// Every master's list opens in the app (Setup records links to /app/l/<doctype>).
describe("every master list opens an app page", () => {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [{ path: "/app", children: appRoutes }],
	});
	it.each([...new Set(MASTERS.map((m) => m.doctype))])("%s", async (doctype) => {
		await router.push(`/app/l/${encodeURIComponent(doctype)}`);
		const at = router.currentRoute.value;
		expect(at.path).not.toBe("/app/settings/setup-records");
		expect(placeholderPaths().has(String(at.matched.at(-1)?.path).replace(/^\/app\//, ""))).toBe(false);
	});
});

// Shared action buttons run inside app screens: they must open what they create through recordLink, never a
// classic desk path.
const SOURCES = import.meta.glob<string>("../modules/**/*.vue", {
	query: "?raw",
	import: "default",
	eager: true,
});
it("no shared component pushes to a classic desk path", () => {
	const offenders = Object.entries(SOURCES)
		.filter(([, src]) => /doctypeFor\([^)]*\)!?\.path|push\(\s*["'`]\/desk\//.test(src))
		.map(([file]) => file);
	expect(offenders).toEqual([]);
});
