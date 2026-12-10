import { describe, expect, it } from "vitest";
import { draftToItem, SAMPLE_ITEMS } from "./inbox.api";

describe("inbox items", () => {
	it("turns a draft into an item with a Submit action and a link to the record", () => {
		const item = draftToItem({
			id: "1",
			doctype: "Purchase Order",
			name: "PUR-ORD-1",
			docstatus: 0,
			amendedFrom: null,
			payload: null,
			createdAt: "2026-12-01",
			supplier: "Acme",
		});
		expect(item.approveLabel).toBe("Submit");
		expect(item.title).toContain("Acme");
		expect(item.openTo).toBe("/app/r/Purchase%20Order/PUR-ORD-1");
	});
	it("sends an over-limit sample item on instead of approving it", () => {
		expect(SAMPLE_ITEMS.find((i) => i.overLimit)?.sendTo).toBe("Claire");
	});
});
