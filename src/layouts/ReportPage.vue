<script setup lang="ts">
import MPageHeader from "../components/morep/MPageHeader.vue";
import MStateView from "../components/morep/MStateView.vue";
import MErrorWithReference from "../components/morep/MErrorWithReference.vue";
import type { Failure, ScreenState } from "./states";

// Report pattern (REP.*): title, the definition in plain words, filters, metric tiles (PT-18), then the table or
// chart. Every figure links to the documents behind it. Read-only: no Primary that changes data.
defineProps<{ title: string; definition?: string; state?: ScreenState; failure?: Failure | null }>();
defineEmits<{ retry: [] }>();
</script>

<template>
	<div
		class="mx-auto flex w-full max-w-content flex-col gap-4 p-4 md:p-8"
		:data-state="state ?? 'default'"
		data-pattern="report"
	>
		<MPageHeader :title="title" :subtitle="definition"
			><template #actions><slot name="actions" /></template
		></MPageHeader>
		<div v-if="$slots.filters" class="flex flex-wrap items-end gap-4"><slot name="filters" /></div>
		<MStateView v-if="state === 'unavailable'" state="unavailable" :unavailable-what="title" />
		<MStateView v-else-if="state === 'denied'" state="denied" :denied-what="title" />
		<MErrorWithReference
			v-else-if="state === 'error'"
			:message="failure?.message"
			:reference="failure?.reference"
			@retry="$emit('retry')"
		/>
		<template v-else>
			<div v-if="$slots.metrics" class="grid grid-cols-1 gap-4 md:grid-cols-3"><slot name="metrics" /></div>
			<slot />
		</template>
	</div>
</template>
