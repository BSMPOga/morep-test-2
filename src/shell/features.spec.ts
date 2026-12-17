import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { MODULES } from "./nav";
import { appRoutes, placeholderPaths } from "./routes";
import { masterFor } from "../modules/masters/definitions";
import { doctypeFor } from "../modules/documents/doctypes";
import { catalogEntry } from "../screens/reports/reports.api";
import MENU from "./menu.fixture.json";
import COMMENTED from "./menu-commented.fixture.json";
import NAV_SOURCE from "./nav.ts?raw";

// Guards the work already done. menu.fixture.json lists every live menu item that has been built; if a merge or
// another fix drops one, renames it or points it somewhere else, this fails. Change the fixture only on purpose.
// Menu items known to open "Not available yet" (still to design), listed so the list cannot grow by accident.
const NOT_BUILT = new Set(["/app/reports/cfo", "/app/reports/coo"]);

const router = createRouter({
	history: createMemoryHistory(),
	routes: [{ path: "/app", component: { render: () => null }, children: appRoutes }],
});
const live = MODULES.flatMap((m) =>
	m.groups.flatMap((g) => g.jobs.map((j) => ({ module: m.label, group: g.label, label: j.label, to: j.to }))),
);

describe("work already done stays done", () => {
	it.each(MENU)("$module › $label is still in the menu at $to", (entry) => {
		expect(live).toContainEqual(entry);
	});

	it.each(live.filter((job) => !NOT_BUILT.has(job.to)))("$module › $label opens a real screen", ({ to }) => {
		const route = router.resolve(to).matched.at(-1);
		expect(route, `${to} has no route`).toBeTruthy();
		const path = route!.path.replace(/^\/app\//, "");
		expect(placeholderPaths().has(path), `${to} opens "Not available yet"`).toBe(false);
		const meta = route!.meta;
		if (meta.report) expect(catalogEntry(String(meta.report)), `${to}: no such report`).toBeTruthy();
		else if (path === "reports/:slug") {
			const slug = String(router.resolve(to).params.slug);
			expect(catalogEntry(slug), `${to}: no such report`).toBeTruthy();
		}
		if (meta.doctype)
			expect(
				masterFor(String(meta.doctype)) ?? doctypeFor(String(meta.doctype)),
				`${to}: no definition`,
			).toBeTruthy();
	});

	// Commented-out menu labels are kept on purpose (screens to come); they may be switched on, never deleted.
	it.each(COMMENTED)("keeps the menu label %s", (job) => {
		expect(NAV_SOURCE.includes(`// ${job}`) || NAV_SOURCE.includes(job)).toBe(true);
	});

	it("the not-built list only holds items that are really not built", () => {
		for (const to of NOT_BUILT) {
			const route = router.resolve(to);
			expect(
				catalogEntry(String(route.params.slug ?? "")),
				`${to} is built now: take it off NOT_BUILT`,
			).toBeFalsy();
		}
	});
});
