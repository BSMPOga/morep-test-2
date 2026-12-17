import { describe, expect, it } from "vitest";
import { CATALOG, catalogEntry, searchCatalog } from "./reports.api";

describe("report catalogue", () => {
	it("has a unique slug for every report", () => {
		expect(new Set(CATALOG.map((entry) => entry.slug)).size).toBe(CATALOG.length);
		expect(catalogEntry("stock-balance")?.module).toBe("Stock");
	});
	it("finds reports by the words of a question", () => {
		expect(searchCatalog("who owes").map((e) => e.key)).toEqual(["receivable"]);
		expect(searchCatalog("")).toHaveLength(CATALOG.length);
		expect(searchCatalog("zzz")).toEqual([]);
	});
});

describe("report catalogue groups", () => {
	it("lists every catalogue report under a question", async () => {
		const { QUESTIONS } = await import("./reports.api");
		const grouped = QUESTIONS.flatMap((group) => group.reports.map((entry) => entry?.slug));
		expect(grouped).not.toContain(undefined);
		expect(new Set(grouped)).toEqual(new Set(CATALOG.map((entry) => entry.slug)));
	});
});
