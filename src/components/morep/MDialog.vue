<script setup lang="ts">
import {
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogOverlay,
	DialogPortal,
	DialogRoot,
	DialogTitle,
} from "reka-ui";
import MIcon from "./MIcon.vue";

// Proposed "Dialog" (D-28): confirm a consequential action. The title says the outcome, the body says what will
// happen (PT-17: what is undone in stock and ledger). Built on reka-ui, the primitives frappe-ui uses underneath.
defineProps<{ title: string; description?: string; width?: "md" | "lg" }>();
const open = defineModel<boolean>("open", { default: false });
</script>

<template>
	<DialogRoot v-model:open="open">
		<DialogPortal>
			<DialogOverlay class="fixed inset-0 z-40 bg-scrim" />
			<DialogContent
				class="fixed left-1/2 top-1/2 z-50 flex max-h-[85vh] w-full -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-lg border border-line bg-surface-0 p-4 shadow-overlay focus:outline-none"
				:class="width === 'lg' ? 'max-w-2xl' : 'max-w-lg'"
			>
				<header class="flex items-start gap-4">
					<DialogTitle class="flex-1 text-heading text-ink">{{ title }}</DialogTitle>
					<DialogClose class="text-muted hover:text-ink" aria-label="Close"
						><MIcon name="close"
					/></DialogClose>
				</header>
				<DialogDescription v-if="description" class="text-body text-ink">{{ description }}</DialogDescription>
				<slot />
				<footer v-if="$slots.actions" class="flex flex-wrap justify-end gap-4">
					<slot name="actions" />
				</footer>
			</DialogContent>
		</DialogPortal>
	</DialogRoot>
</template>
