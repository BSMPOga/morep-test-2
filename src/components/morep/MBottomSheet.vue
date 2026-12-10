<script setup lang="ts">
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from "reka-ui";

// Proposed "Bottom sheet" (D-28): on the phone, secondary actions and filters slide up; 48 px targets; drag handle;
// closes on Escape or a tap outside.
defineProps<{ title: string }>();
const open = defineModel<boolean>("open", { default: false });
</script>

<template>
	<DialogRoot v-model:open="open">
		<DialogPortal>
			<DialogOverlay class="fixed inset-0 z-40 bg-scrim" />
			<DialogContent
				class="fixed inset-x-0 bottom-0 z-50 flex max-h-[80vh] flex-col gap-4 overflow-y-auto rounded-t-lg border-t border-line bg-surface-0 p-4 shadow-overlay focus:outline-none"
			>
				<span class="mx-auto h-1 w-10 rounded-full bg-line-strong" aria-hidden="true" />
				<DialogTitle class="text-heading text-ink">{{ title }}</DialogTitle>
				<slot />
			</DialogContent>
		</DialogPortal>
	</DialogRoot>
</template>
