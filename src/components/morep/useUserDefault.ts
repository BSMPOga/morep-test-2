import { inject, watch, type Ref } from "vue";
import { myUserPermissions } from "../../modules/masters/masters.api";
import { userDefault } from "../../shared/user-permissions";

// MField provides whether its control is required, so a link inside a required field knows it.
export const FIELD_REQUIRED = Symbol("fieldRequired");

// A required link left empty takes the user's default record for its doctype from their user permissions
// (docs/modules/user-permissions.md): only into an empty, editable field, so it never overwrites a choice.
export function useUserDefault(
	doctype: () => string,
	required: () => boolean | undefined,
	disabled: () => boolean | undefined,
	model: Ref<string>,
) {
	const fromField = inject<() => boolean>(FIELD_REQUIRED, () => false);
	watch(
		() => [doctype(), required() || fromField(), disabled()] as const,
		async ([name, isRequired, isDisabled]) => {
			if (!isRequired || isDisabled || model.value) return;
			const found = userDefault(await myUserPermissions(), name);
			if (found && !model.value && doctype() === name) model.value = found;
		},
		{ immediate: true },
	);
}
