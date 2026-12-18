<script setup lang="ts">
import { computed } from "vue";
import MCombobox from "./MCombobox.vue";
import { useLinkSearch } from "./useLinkSearch";
import { useUserDefault } from "./useUserDefault";
import type { LinkDoctype } from "../../modules/masters/definitions";
import type { MasterOption } from "../../modules/masters/masters.api";

// A link to a setup record (supplier, item, warehouse, ...): server search, the value is the row's id.
const props = defineProps<{
	doctype: LinkDoctype;
	pick?: (option: MasterOption) => boolean;
	id?: string;
	placeholder?: string;
	invalid?: boolean;
	disabled?: boolean;
	describedBy?: string;
	// Required: an empty value takes the user's default record (user permissions). Inside MField, its own flag.
	required?: boolean;
}>();
const model = defineModel<string>({ default: "" });
useUserDefault(
	() => props.doctype,
	() => props.required,
	() => props.disabled,
	model,
);
const link = useLinkSearch({ doctype: () => props.doctype, model, pick: props.pick });
const value = computed({ get: () => model.value, set: (id: string) => link.choose(id ?? "") });
const { query, open } = link;
</script>

<template>
	<MCombobox
		:id="id"
		v-model="value"
		v-model:query="query"
		v-model:open="open"
		:options="link.options.value"
		:loading="link.searching.value"
		:more="link.more.value"
		:display-name="link.selected.value?.name"
		:placeholder="placeholder"
		:invalid="invalid"
		:disabled="disabled"
		:described-by="describedBy"
		:empty-text="link.term.value ? 'No matches' : 'Nothing to choose'"
		@load-more="link.search(true)"
	/>
</template>
