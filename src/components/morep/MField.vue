<script setup lang="ts">
import { computed, provide, useId } from "vue";
import { FIELD_REQUIRED } from "./useUserDefault";
import MIcon from "./MIcon.vue";

// Figma "Field": visible label (WCAG), the control, then help or the server's validation message for this field.
// The default slot receives the ids and state the control needs: { id, describedBy, invalid, disabled }.
const props = defineProps<{
	label: string;
	help?: string;
	error?: string;
	required?: boolean;
	disabled?: boolean;
	id?: string;
}>();
provide(FIELD_REQUIRED, () => Boolean(props.required));
const autoId = useId();
const id = computed(() => props.id ?? `f-${autoId}`);
const describedBy = computed(() => (props.error || props.help ? `${id.value}-msg` : undefined));
</script>

<template>
	<div class="flex min-w-0 flex-col gap-1" :data-field="label">
		<label :for="id" class="text-label text-ink">
			{{ label }}<span v-if="required" class="text-danger" aria-hidden="true"> *</span>
		</label>
		<slot :id="id" :described-by="describedBy" :invalid="!!error" :disabled="!!disabled" />
		<p
			v-if="error"
			:id="`${id}-msg`"
			class="flex items-center gap-1 text-caption text-danger"
			data-field-error
		>
			<MIcon name="blocked" :size="16" />{{ error }}
		</p>
		<p v-else-if="help" :id="`${id}-msg`" class="text-caption text-muted">{{ help }}</p>
	</div>
</template>
