import { describe, expect, it } from "vitest";
import type { DocumentRow } from "../../modules/documents/documents.api";
import { explain, num, rowsOf, str } from "./stock-operations.api";

const doc = (payload: Record<string, unknown> | null): DocumentRow => ({
	id: "1",
	doctype: "Pick List",
	name: "STO-PICK-2026-00001",
	docstatus: 0,
	amendedFrom: null,
	payload,
	createdAt: "2026-12-10T10:00:00Z",
});

describe("stock-operations helpers", () => {
	it("reads strings, numbers and rows loosely", () => {
		expect(str(null)).toBe("");
		expect(str(5)).toBe("5");
		expect(num("40")).toBe(40);
		expect(num(undefined)).toBe(0);
		expect(rowsOf(doc(null))).toEqual([]);
		expect(rowsOf(doc({ items: [{ id: "a" }] }))).toEqual([{ id: "a" }]);
		expect(rowsOf(doc({ readings: [{ id: "r" }] }), "readings")).toEqual([{ id: "r" }]);
	});

	it("names what the server refused in a validation banner", () => {
		const failure = {
			state: "validation" as const,
			message: "Check the highlighted fields.",
			fieldErrors: [{ field: "items.0.pickedQty", message: "Must be above zero" }],
		};
		expect(explain(failure).message).toBe("items.0.pickedQty: Must be above zero");
		expect(explain(null)).toBeNull();
		const plain = { state: "blocked" as const, message: "Out of stock", fieldErrors: [] };
		expect(explain(plain)).toBe(plain);
	});
});
