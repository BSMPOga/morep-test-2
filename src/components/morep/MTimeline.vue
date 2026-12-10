<script setup lang="ts">
import MTimelineStep, { type StepState } from "./MTimelineStep.vue";

// A list of timeline steps (approval route, "Where it is").
defineProps<{ steps: { state: StepState; text: string }[]; label?: string }>();
</script>

<template>
	<ol class="flex flex-col gap-2" :aria-label="label">
		<MTimelineStep v-for="(step, i) in steps" :key="i" :state="step.state" :text="step.text" />
	</ol>
</template>
