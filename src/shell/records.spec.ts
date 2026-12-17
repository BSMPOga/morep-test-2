import { describe, expect, it } from "vitest";
import { masterFor } from "../modules/masters/definitions";
import { doctypeFor } from "../modules/documents/doctypes";
import { catalogEntry } from "../screens/reports/reports.api";
import { appRoutes } from "./routes";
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
