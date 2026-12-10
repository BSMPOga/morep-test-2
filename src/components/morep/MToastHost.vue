<script setup lang="ts">
import MIcon from "./MIcon.vue";
import { dismissToast, toasts } from "./toast";

// Renders the toasts raised with showToast(); mounted once by the app shell. Polite live region.
const ICON = { info: "info", success: "check", danger: "blocked" } as const;
const CLS = { info: "text-brand", success: "text-success", danger: "text-danger" } as const;
</script>

<template>
	<div
		class="pointer-events-none fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2"
		aria-live="polite"
		role="status"
	>
		<div
			v-for="toast in toasts"
			:key="toast.id"
			class="pointer-events-auto flex min-w-80 max-w-lg items-center gap-2 rounded-md border border-line bg-surface-0 px-4 py-2 shadow-overlay"
			data-toast
		>
			<MIcon :name="ICON[toast.tone]" :class="CLS[toast.tone]" />
			<p class="flex-1 text-body-list text-ink">{{ toast.text }}</p>
			<button
				v-if="toast.undo"
				type="button"
				class="text-label text-brand hover:underline"
				@click="
					toast.undo?.();
					dismissToast(toast.id);
				"
			>
				Undo
			</button>
			<button
				type="button"
				class="text-muted hover:text-ink"
				aria-label="Dismiss"
				@click="dismissToast(toast.id)"
			>
				<MIcon name="close" :size="16" />
			</button>
		</div>
	</div>
</template>
