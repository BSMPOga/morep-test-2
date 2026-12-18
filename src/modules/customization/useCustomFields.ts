import { ref, shallowRef } from "vue";
import { ApiError } from "../../api/client";
import { missingRequired, toBody, type Field } from "../masters/definitions";
import { getMeta, toFields } from "./customization";

// A document's custom fields on a screen of its own (New sales order, New purchase order, ...): their definitions,
// the values typed, and the body's `custom` on save. A missing mandatory field stops the save with its label.
export function useCustomFields(doctype: string) {
	const fields = shallowRef<Field[]>([]);
	const values = ref<Record<string, unknown>>({});
	getMeta(doctype)
		.then((meta) => (fields.value = toFields(meta.fields)))
		.catch(() => (fields.value = []));

	// A saved document's values (its payload's `custom`).
	const load = (payload: Record<string, unknown> | null | undefined) => {
		values.value = { ...((payload?.custom ?? {}) as Record<string, unknown>) };
	};
	const reset = () => (values.value = {});

	function body(): Record<string, unknown> {
		const missing = missingRequired(fields.value, values.value);
		if (missing.length)
			throw new ApiError(
				422,
				"Fix these and try again:",
				missing.map((error) => ({
					field: fields.value.find((f) => f.key === error.field)?.label ?? error.field,
					message: error.message,
				})),
			);
		return toBody(fields.value, values.value, true);
	}

	return { doctype, fields, values, load, reset, body };
}
export type CustomFieldsState = ReturnType<typeof useCustomFields>;
