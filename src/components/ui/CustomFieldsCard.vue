<script setup lang="ts">
import { MCard } from "../morep";
import CustomFieldsGrid from "./CustomFieldsGrid.vue";
import type { CustomFieldsState } from "../../modules/customization/useCustomFields";

// The "Custom fields" card of a document screen; nothing when the doctype has none.
defineProps<{ state: CustomFieldsState; disabled?: boolean }>();
</script>

<template>
	<MCard v-if="state.fields.value.length" title="Custom fields">
		<CustomFieldsGrid v-model="state.values.value" :fields="state.fields.value" :disabled="disabled" />
	</MCard>
</template>
