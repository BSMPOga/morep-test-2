import { ACCOUNTS_FORMS } from "../accounts/accounts";
import { ASSET_FORMS } from "../assets/assets";
import { BUYING_FORMS, type BuyingForm } from "../buying/buying";
import type { Field } from "../masters/definitions";
import { SELLING_FORMS } from "../selling/selling";
import { STOCK_FORMS } from "../stock/stock";
import { MANUFACTURING_FORMS } from "../manufacturing/manufacturing";
import { PROJECT_FORMS } from "../projects/projects";
import { STOCK_OPERATIONS_FORMS } from "../stock-operations/stock-operations";

// Every buying, selling, asset, stock, manufacturing, projects and accounts form, by doctype.
export const TRANSACTION_FORMS: Record<string, BuyingForm> = {
	...BUYING_FORMS,
	...SELLING_FORMS,
	...ASSET_FORMS,
	...STOCK_FORMS,
	...MANUFACTURING_FORMS,
	...PROJECT_FORMS,
	...ACCOUNTS_FORMS,
	...STOCK_OPERATIONS_FORMS,
};

// Whole-number fields (a tax row's Reference Row #) are typed as text; the API takes a number, or nothing when the
// field is left empty. Anything else typed stays as it is, so the check names the field.
const whole = (value: unknown) =>
	value === "" || value == null ? null : /^-?\d+$/.test(String(value)) ? Number(value) : value;
export function wholeNumbers(form: BuyingForm, values: Record<string, unknown>) {
	const fix = (row: Record<string, unknown>, fields: Field[]) => {
		const out = { ...row };
		for (const field of fields)
			if (field.type === "int" && field.key in out) out[field.key] = whole(out[field.key]);
		return out;
	};
	const out = fix(values, form.header);
	for (const table of form.tables)
		if (Array.isArray(out[table.key]))
			out[table.key] = (out[table.key] as Record<string, unknown>[]).map((row) => fix(row, table.columns));
	return out;
}
