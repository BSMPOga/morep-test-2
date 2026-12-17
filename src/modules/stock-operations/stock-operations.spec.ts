import { STOCK_OPERATIONS_DOCTYPES } from "../../shared";
import { describe, expect, it } from "vitest";
import { STOCK_OPERATIONS_FORMS } from "./stock-operations";
import { moduleForPath } from "../../desk/registry";
import { doctypeFor } from "../documents/doctypes";
import { masterFor, withLink, type Field } from "../masters/definitions";
import { TRANSACTION_FORMS } from "../transactions/forms";
import { routes as stockRoutes } from "../../screens/stock/routes";

describe("stock operations", () => {
	it("every stock operations document has a form and a page under Stock", () => {
		for (const doctype of STOCK_OPERATIONS_DOCTYPES) {
			expect(TRANSACTION_FORMS[doctype]).toBeDefined();
			const definition = doctypeFor(doctype)!;
			expect(definition.module).toBe("stock");
			expect(moduleForPath(definition.path)?.key).toBe("stock");
		}
	});

	it("the new masters have pages under Stock", () => {
		for (const doctype of ["Quality Inspection Parameter", "Quality Inspection Template", "Putaway Rule"]) {
			expect(moduleForPath(masterFor(doctype)!.path)?.key).toBe("stock");
		}
	});

	it("exposes stock overview and list/add/detail routes for stock setup masters", () => {
		const paths = new Set(stockRoutes.map((route) => route.path));
		expect(paths).toContain("stock/overview");
		for (const path of [
			"stock/warehouses",
			"stock/items",
			"stock/price-lists",
			"stock/putaway-rules",
			"stock/serial",
			"stock/batches",
			"stock/item-groups",
			"stock/uoms",
			"stock/item-prices",
			"stock/inspections/template",
			"stock/inspections/criteria",
		]) {
			expect(paths).toContain(path);
			expect(paths).toContain(`${path}/new`);
			expect(paths).toContain(`${path}/:id`);
		}
	});

	it("a shipment's party links to a customer or supplier, never to the company itself", () => {
		const party: Field = { key: "pickupPartyId", label: "Party", type: "link", linkBy: "pickupFromType" };
		expect(withLink(party, { pickupFromType: "Customer" }).link).toBe("Customer");
		expect(withLink(party, { pickupFromType: "Company" }).link).toBeUndefined();
	});

	it("an inspection links to the document its reference type names, drafts included", () => {
		const reference = TRANSACTION_FORMS["Quality Inspection"].header.find(
			(field) => field.key === "referenceId",
		)!;
		expect(withLink(reference, { referenceType: "Delivery Note" }).link).toBe("Delivery Note");
		expect(reference.pick?.({ id: "1", name: "DN-1", docstatus: 0 })).toBe(true);
		expect(reference.pick?.({ id: "2", name: "DN-2", docstatus: 2 })).toBe(false);
	});
});

describe("quality inspection readings", () => {
	it("a new reading row is numeric, so readings within limits are accepted", async () => {
		const { blank } = await import("../masters/definitions");
		const { readingStatus } = await import("../../shared/stock-operations");
		const columns = STOCK_OPERATIONS_FORMS["Quality Inspection"].tables[0]!.columns;
		const row: Record<string, unknown> = {
			...blank(columns),
			minValue: "5",
			maxValue: "10",
			reading: "7\n8",
		};
		expect(row.numeric).toBe(true);
		expect(readingStatus(row as never)).toBe("Accepted");
	});
});
