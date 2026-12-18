import { describe, expect, it } from "vitest";
import { DRAFT_DOCTYPES, draftToItem } from "./inbox.api";

describe("inbox items", () => {
	it("turns a submit-capable draft into an item linked to its record", () => {
		const item = draftToItem({
			id: "1",
			doctype: "Sales Order",
			name: "PUR-ORD-1",
			docstatus: 0,
			amendedFrom: null,
			payload: null,
			createdAt: "2026-12-01",
			supplier: "Acme",
		});
		expect(item.real).toEqual({ doctype: "Sales Order", name: "PUR-ORD-1" });
		expect(item.title).toContain("Acme");
		expect(item.openTo).toBe("/app/r/Sales%20Order/PUR-ORD-1");
	});
	it("leaves Purchase Orders out because they use a separate approval action", () => {
		expect(DRAFT_DOCTYPES).toContain("Purchase Invoice");
		expect(DRAFT_DOCTYPES).not.toContain("Purchase Order");
	});
});
