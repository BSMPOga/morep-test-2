<script setup lang="ts">
import { computed, onBeforeUnmount, provide, ref, useId, watch } from "vue";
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
// A required field left empty says so as soon as the user leaves it, not only on Save.
const box = ref<HTMLElement | null>(null);
const missing = ref(false);
function empty() {
	const control = box.value?.querySelector<HTMLInputElement>(
		"input:not([type=hidden]):not(.sr-only), select, textarea",
	);
	if (!control || control.type === "checkbox" || control.type === "radio") return false;
	return !control.value.trim();
}
function check() {
	if (!props.required || props.disabled) return;
	// Let a picked option or date land first.
	setTimeout(() => (missing.value = empty()), 200);
}
function recheck() {
	if (missing.value) missing.value = empty();
}
// A picked link or date sets the value without an input event: keep looking while the message shows.
let poll: ReturnType<typeof setInterval> | undefined;
watch(missing, (on) => {
	clearInterval(poll);
	if (on) poll = setInterval(recheck, 500);
});
onBeforeUnmount(() => clearInterval(poll));
const shown = computed(
	() => props.error || (missing.value ? `${props.label.replace(/\s*\*$/, "")} is required` : ""),
);
const describedBy = computed(() => (shown.value || props.help ? `${id.value}-msg` : undefined));
</script>

<template>
	<div
		ref="box"
		class="flex min-w-0 flex-col gap-1"
		:data-field="label"
		@focusout="check"
		@input="recheck"
		@change="recheck"
	>
		<label :for="id" class="text-label text-ink">
			{{ label }}<span v-if="required" class="text-danger" aria-hidden="true"> *</span>
		</label>
		<slot :id="id" :described-by="describedBy" :invalid="!!shown" :disabled="!!disabled" />
		<p
			v-if="shown"
			:id="`${id}-msg`"
			class="flex items-center gap-1 text-caption text-danger"
			data-field-error
		>
			<MIcon name="blocked" :size="16" />{{ shown }}
		</p>
		<p v-else-if="help" :id="`${id}-msg`" class="text-caption text-muted">{{ help }}</p>
	</div>
</template>
