import { describe, expect, it } from "vitest";
import type { DocumentRow } from "../../modules/documents/documents.api";
import {
	explain,
	num,
	pickQuantity,
	pickQuantityValue,
	rowsOf,
	salesOrdersToPick,
	str,
} from "./stock-operations.api";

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

	it("offers only submitted sales orders that still need delivery", () => {
		const orders = [
			{ ...doc({ status: "To Deliver", perDelivered: 0 }), doctype: "Sales Order", docstatus: 1 },
			{ ...doc({ status: "To Deliver", perDelivered: 100 }), doctype: "Sales Order", docstatus: 1 },
			{ ...doc({ status: "On Hold", perDelivered: 0 }), doctype: "Sales Order", docstatus: 1 },
			{ ...doc({ status: "To Deliver", perDelivered: 0 }), doctype: "Sales Order", docstatus: 0 },
		];

		expect(salesOrdersToPick(orders).map((order) => order.name)).toEqual(["STO-PICK-2026-00001"]);
	});

	it("falls back to the row quantity when a pick list reports zero stock quantity", () => {
		const row = { qty: "6", stockQty: "0" };

		expect(pickQuantity(row)).toBe(6);
		expect(pickQuantityValue(row)).toBe("6");
	});

	it("keeps the entered quantity when stock quantity is a different converted value", () => {
		expect(pickQuantityValue({ qty: "6", stockQty: "10" })).toBe("6");
		expect(pickQuantity({ qty: "6", stockQty: "10" })).toBe(10);
	});
});
