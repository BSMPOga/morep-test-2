<script setup lang="ts">
import MIcon from "./MIcon.vue";
import type { IconName } from "./icons";

// PT-08 Empty: say why it is empty and the one useful next action; never a blank table.
defineProps<{ title: string; reason?: string; icon?: IconName }>();
</script>

<template>
	<div class="flex flex-col items-start gap-2 py-4" data-state="empty">
		<MIcon :name="icon ?? 'inbox'" :size="24" class="text-muted" />
		<p class="text-heading text-ink">{{ title }}</p>
		<p v-if="reason" class="text-body text-muted">{{ reason }}</p>
		<div v-if="$slots.default" class="mt-2 flex gap-2"><slot /></div>
	</div>
</template>
