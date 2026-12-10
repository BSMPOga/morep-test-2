<script setup lang="ts">
import { ref, useId } from "vue";
import MIcon from "./MIcon.vue";

// PT-02 Minimal fields + More details: every other FRD field sits behind this disclosure.
const props = defineProps<{ label?: string; open?: boolean }>();
const open = ref(props.open ?? false);
const id = `more-${useId()}`;
</script>

<template>
	<div class="flex flex-col gap-4">
		<button
			type="button"
			class="inline-flex items-center gap-2 self-start text-label text-brand hover:underline"
			:aria-expanded="open"
			:aria-controls="id"
			@click="open = !open"
		>
			<MIcon :name="open ? 'chevron_down' : 'chevron_right'" />{{ label ?? "More details" }}
		</button>
		<div v-show="open" :id="id"><slot /></div>
	</div>
</template>
