import { describe, expect, it } from "vitest";
import { z } from "zod";
import { documentPayloadSchemas, errorLines, errorPlace } from "./index";
import { TRANSACTION_FORMS, wholeNumbers } from "../modules/transactions/forms";

describe("validation messages", () => {
	it("says what to do instead of zod's defaults", () => {
		const message = (schema: z.ZodType, value: unknown) => schema.safeParse(value).error?.issues[0]?.message;
		expect(message(z.number(), "3")).toBe("Enter a number");
		expect(message(z.string(), undefined)).toBe("This field is required");
		expect(message(z.enum(["A", "B"]), "C")).toBe("Choose one of the options");
		expect(message(z.string().uuid(), "x")).toBe("Choose from the list");
		expect(message(z.array(z.string()).min(1), [])).toBe("Add at least 1 line");
		// A schema's own message still wins.
		expect(message(z.string().regex(/^\d+$/, "Enter digits only"), "x")).toBe("Enter digits only");
	});

	it("says where each problem is, in the form's words", () => {
		expect(errorPlace("items.0.qty")).toBe("Items, row 1 · Qty");
		expect(errorPlace("supplierId")).toBe("Supplier");
		const labels = { table: () => "Taxes and Charges", field: () => "Reference Row #" };
		expect(errorLines([{ field: "taxes.1.rowId", message: "Enter a number" }], labels)).toEqual([
			"Taxes and Charges, row 2 · Reference Row #: Enter a number",
		]);
	});
});

describe("Purchase Receipt with a tax row", () => {
	it("saves when Reference Row # is left empty or typed as text", () => {
		const form = TRANSACTION_FORMS["Purchase Receipt"]!;
		const taxRow = (rowId: unknown) => ({
			chargeType: "On Net Total",
			accountHeadId: "a1",
			rate: "7.5",
			rowId,
		});
		const values = (rowId: unknown) => ({
			postingDate: "2026-12-16",
			supplierId: "s1",
			items: [],
			taxes: [taxRow(rowId)],
		});
		const taxes = (rowId: unknown) =>
			(wholeNumbers(form, values(rowId)).taxes as { rowId: unknown }[])[0]!.rowId;
		expect(taxes("")).toBeNull();
		expect(taxes("2")).toBe(2);
		const schema = documentPayloadSchemas["Purchase Receipt"];
		const issue = (rowId: unknown) =>
			schema.safeParse(wholeNumbers(form, values(rowId))).error?.issues.find((i) => i.path.includes("rowId"));
		// Unconverted, the blank Reference Row # is what failed with "expected number, received string".
		expect(schema.safeParse(values("")).error?.issues.some((i) => i.path.includes("rowId"))).toBe(true);
		expect(issue("")).toBeUndefined();
		expect(issue("2")).toBeUndefined();
	});
});
