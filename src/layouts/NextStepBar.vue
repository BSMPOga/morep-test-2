<script setup lang="ts">
import MIcon from "../components/morep/MIcon.vue";
import MButton from "../components/morep/MButton.vue";

// PT-06 success + PT-11 document chain: after a step is done, say what happened and offer the next document.
defineProps<{ message: string; next?: { label: string; to: string }; undo?: boolean }>();
defineEmits<{ undo: [] }>();
</script>

<template>
	<section
		role="status"
		class="flex flex-wrap items-center gap-4 rounded-md border border-success bg-success-tint p-4"
		data-pattern="next-step"
	>
		<MIcon name="check" class="text-success" />
		<p class="min-w-0 flex-1 text-body text-ink">{{ message }}</p>
		<MButton v-if="undo" variant="tertiary" @click="$emit('undo')">Undo</MButton>
		<MButton v-if="next" variant="primary" :to="next.to" icon-right="chevron_right">{{ next.label }}</MButton>
	</section>
</template>
