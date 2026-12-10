<script setup lang="ts">
import MBanner from "./MBanner.vue";
import MEmptyState from "./MEmptyState.vue";
import MErrorWithReference from "./MErrorWithReference.vue";
import MSkeleton from "./MSkeleton.vue";

// The page-level states every screen handles (rule 3): loading (PT-09), error (PT-19), permission denied, not
// available yet (red screens, RED_SCREENS = shells) and empty (PT-08). In the "ready" state it renders its slot.
// Validation, blocked, waiting, success and offline are banners inside the ready content (PT-03 to PT-07).
export type ViewState = "loading" | "ready" | "empty" | "error" | "denied" | "unavailable";
defineProps<{
	state: ViewState;
	emptyTitle?: string;
	emptyReason?: string;
	errorMessage?: string;
	errorReference?: string;
	deniedWhat?: string;
	unavailableWhat?: string;
}>();
defineEmits<{ retry: [] }>();
</script>

<template>
	<div v-if="state === 'loading'" class="flex flex-col gap-4" aria-busy="true" data-state="loading">
		<slot name="loading">
			<MSkeleton class="h-6 w-1/3" />
			<MSkeleton class="h-40 w-full" />
			<MSkeleton class="h-24 w-2/3" />
		</slot>
	</div>
	<MErrorWithReference
		v-else-if="state === 'error'"
		:message="errorMessage"
		:reference="errorReference"
		data-state="error"
		@retry="$emit('retry')"
	/>
	<MBanner v-else-if="state === 'denied'" type="info" data-state="denied">
		You do not have access to {{ deniedWhat ?? "this" }}. Ask your System Manager if you need it.
	</MBanner>
	<div v-else-if="state === 'unavailable'" class="flex flex-col gap-4" data-state="unavailable">
		<MBanner type="info" reference="Not available yet">
			{{ unavailableWhat ?? "This screen" }} is not available yet: the back end it needs is still being built.
			Nothing here is saved or sent.
		</MBanner>
		<slot name="unavailable" />
	</div>
	<MEmptyState v-else-if="state === 'empty'" :title="emptyTitle ?? 'Nothing here yet'" :reason="emptyReason">
		<slot name="empty-action" />
	</MEmptyState>
	<slot v-else />
</template>
