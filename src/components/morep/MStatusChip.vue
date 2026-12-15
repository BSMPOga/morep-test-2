<script setup lang="ts">
import { computed } from "vue";
import MIcon from "./MIcon.vue";
import type { IconName } from "./icons";

// Figma "Status chip". Status is never colour alone: every chip has a word, and every tone but Neutral an icon.
// Computed statuses are always shown with this chip, never as an editable field.
export type ChipTone = "neutral" | "info" | "success" | "warning" | "danger" | "waiting";
const props = withDefaults(defineProps<{ tone?: ChipTone; label?: string; icon?: IconName }>(), {
	tone: "neutral",
});

const TONES: Record<ChipTone, { cls: string; icon?: IconName }> = {
	neutral: { cls: "border border-line bg-surface-100 text-ink" },
	info: { cls: "bg-brand-tint text-brand", icon: "info" },
	success: { cls: "bg-success-tint text-success", icon: "check" },
	warning: { cls: "bg-warning-tint text-warning-strong", icon: "alert" },
	danger: { cls: "bg-danger-tint text-danger", icon: "blocked" },
	waiting: { cls: "border border-line bg-surface-0 text-muted", icon: "clock" },
};
const icon = computed(() => props.icon ?? TONES[props.tone].icon);
</script>

<template>
	<span
		class="inline-flex h-7 max-w-full items-center gap-1 whitespace-nowrap rounded-sm px-2 py-1 text-label"
		:class="TONES[tone].cls"
		:data-tone="tone"
	>
		<MIcon v-if="icon" :name="icon" :size="16" />
		<span class="truncate"
			><slot>{{ label }}</slot></span
		>
	</span>
</template>
