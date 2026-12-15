<script setup lang="ts">
import MIcon from "./MIcon.vue";
import type { IconName } from "./icons";

// Figma "Timeline step": icon + "status · who · date with year, 24 h" (D-12). Waiting says on whom and since when.
export type StepState = "done" | "current" | "waiting" | "upcoming" | "blocked";
defineProps<{ state: StepState; text?: string }>();
const STATES: Record<StepState, { icon: IconName; icon_cls: string; text: string }> = {
	done: { icon: "check", icon_cls: "text-success", text: "text-ink" },
	current: { icon: "clock", icon_cls: "text-brand", text: "text-ink" },
	waiting: { icon: "clock", icon_cls: "text-muted", text: "text-ink" },
	upcoming: { icon: "chevron_right", icon_cls: "text-muted", text: "text-muted" },
	blocked: { icon: "blocked", icon_cls: "text-danger", text: "text-ink" },
};
</script>

<template>
	<li class="flex items-start gap-2 py-1" :data-step="state">
		<MIcon :name="STATES[state].icon" :class="STATES[state].icon_cls" />
		<span class="text-label" :class="STATES[state].text"
			><slot>{{ text }}</slot></span
		>
	</li>
</template>
