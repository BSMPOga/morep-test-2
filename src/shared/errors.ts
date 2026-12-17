import { z } from "zod";
type FieldError = { field: string; message: string };

// Validation messages people can act on, in place of zod's defaults ("Invalid input: expected number, received
// string"). A schema's own message ("Enter an amount with up to 2 decimal places") still wins.
z.config({
	customError: (issue) => {
		const blank = issue.input === undefined || issue.input === null || issue.input === "";
		switch (issue.code) {
			case "invalid_type":
				if (blank) return "This field is required";
				if (issue.expected === "number" || issue.expected === "int") return "Enter a number";
				if (issue.expected === "boolean") return "Tick or untick this box";
				if (issue.expected === "array") return "Add at least one line";
				return "Enter a valid value";
			case "too_small":
				if (issue.origin === "array")
					return `Add at least ${issue.minimum} line${issue.minimum === 1 ? "" : "s"}`;
				if (issue.origin === "string") return blank ? "This field is required" : "This is too short";
				return `Enter ${issue.inclusive ? "at least" : "more than"} ${issue.minimum}`;
			case "too_big":
				if (issue.origin === "string") return `Use at most ${issue.maximum} characters`;
				return `Enter ${issue.inclusive ? "at most" : "less than"} ${issue.maximum}`;
			case "invalid_value":
				return "Choose one of the options";
			case "invalid_format":
				if (issue.format === "uuid") return "Choose from the list";
				if (issue.format === "email") return "Enter a valid email address";
				return "Enter a valid value";
			default:
				return undefined;
		}
	},
});

// "items.0.qty" → "Items, row 1 · Qty", for an error the screen cannot point at. `labels` names what it knows
// (a form's sections and fields); anything else is spelled from its key ("rowId" → "Row").
export function errorPlace(
	path: string,
	labels: {
		field?: (key: string, table?: string) => string | undefined;
		table?: (key: string) => string | undefined;
	} = {},
): string {
	const words = (key: string) => {
		const text = key
			.replace(/Id$/, "")
			.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
			.toLowerCase();
		return text.charAt(0).toUpperCase() + text.slice(1);
	};
	const [first, index, key] = path.split(".");
	if (first && index !== undefined && /^\d+$/.test(index) && key) {
		const table = labels.table?.(first) ?? words(first);
		return `${table}, row ${Number(index) + 1} · ${labels.field?.(key, first) ?? words(key)}`;
	}
	return labels.field?.(path) ?? words(first ?? path);
}

export const errorLines = (errors: FieldError[], labels?: Parameters<typeof errorPlace>[1]) =>
	errors.map((error) => `${errorPlace(error.field, labels)}: ${error.message}`);
