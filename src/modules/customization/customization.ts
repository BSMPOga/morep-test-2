import { apiRequest } from "../../api/client";
import type {
	CustomDocTypeSummary,
	CustomFieldDef,
	CustomizationMeta,
	FieldType as CustomFieldType,
	FormCustomization,
	PropertySetterDef,
} from "../../shared/customization";
import type { Field, FieldType, LinkDoctype } from "../masters/definitions";

// Custom fields, Customize Form and custom DocTypes (docs/modules/customization.md in the API).

export const getMeta = (doctype: string) =>
	apiRequest<CustomizationMeta>(`/customization/meta/${encodeURIComponent(doctype)}`, { auth: true });

export const listCustomDoctypes = () =>
	apiRequest<CustomDocTypeSummary[]>("/customization/doctypes", { auth: true });

export const listCustomizable = () => apiRequest<string[]>("/customization/customizable", { auth: true });

export const saveForm = (doctype: string, body: FormCustomization) =>
	apiRequest<CustomizationMeta>(`/customization/forms/${encodeURIComponent(doctype)}`, {
		auth: true,
		method: "PUT",
		body,
	});

const TYPES: Record<CustomFieldType, FieldType> = {
	Data: "data",
	Text: "text",
	Int: "int",
	Float: "decimal",
	Currency: "decimal",
	Check: "check",
	Date: "date",
	Datetime: "datetime",
	Select: "select",
	Link: "link",
	Table: "table",
};

// Custom field definitions as form fields. `children`: the fields of the child DocTypes Table fields use.
export function toFields(defs: CustomFieldDef[], children: Record<string, CustomFieldDef[]> = {}): Field[] {
	return defs
		.filter((def) => !def.hidden)
		.map((def) => ({
			key: def.fieldname,
			label: def.label,
			type: TYPES[def.fieldtype],
			required: def.reqd,
			readOnly: def.readOnly,
			...(def.fieldtype === "Select"
				? {
						options: (def.options ?? "")
							.split("\n")
							.map((option) => option.trim())
							.filter(Boolean),
					}
				: {}),
			...(def.fieldtype === "Link" ? { link: (def.options ?? undefined) as LinkDoctype | undefined } : {}),
			...(def.fieldtype === "Table" ? { columns: toFields(children[def.options ?? ""] ?? []) } : {}),
			...(def.default !== null && def.fieldtype !== "Table"
				? { default: def.fieldtype === "Check" ? def.default === "1" : def.default }
				: {}),
		}));
}

// A standard field as Customize Form changed it: label, mandatory and default.
export function withProperties(field: Field, properties: PropertySetterDef[]): Field {
	const own = properties.filter((row) => row.fieldname === field.key);
	const value = (property: PropertySetterDef["property"]) =>
		own.find((row) => row.property === property)?.value;
	return {
		...field,
		label: value("label") ?? field.label,
		required: value("reqd") === "1" || field.required,
		default: value("default") ?? field.default,
	};
}

export const isHidden = (field: Field, properties: PropertySetterDef[]) =>
	properties.some((row) => row.fieldname === field.key && row.property === "hidden" && row.value === "1");

// A custom DocType by its slug, with its fields as form fields and its in-list-view fields (read from the payload).
export async function loadCustomDoctype(slug: string) {
	const summary = (await listCustomDoctypes()).find((row) => row.slug === slug && !row.isChildTable);
	if (!summary) return null;
	const meta = await getMeta(summary.name);
	return {
		summary,
		meta,
		fields: toFields(meta.fields, meta.children),
		listFields: meta.fields.filter((def) => def.inListView && def.fieldtype !== "Table"),
	};
}
export type CustomDoctype = NonNullable<Awaited<ReturnType<typeof loadCustomDoctype>>>;

// Where a custom DocType's records open in the app.
export const customDocumentsPath = "/app/settings/custom-documents";
