<script setup lang="ts">
import MPageHeader from "../components/morep/MPageHeader.vue";
import MStateView from "../components/morep/MStateView.vue";
import MSkeleton from "../components/morep/MSkeleton.vue";
import MStatusChip from "../components/morep/MStatusChip.vue";
import type { ScreenState } from "./states";

// The inbox pattern (INBOX.*, PT-12/PT-13): a header with counts, filter chips by kind, and one Inbox card per item,
// oldest first. Card actions are Secondary; the screen's Primary stays top right.
// The count is a neutral chip next to the title ("3 items"); the status line says how old the oldest item is and the
// sort order ("Oldest waiting since 7 Dec 2026, 08:14 · sorted by need date").
withDefaults(
	defineProps<{
		title: string;
		count?: number;
		statusLine?: string;
		state?: ScreenState;
		emptyTitle?: string;
		emptyReason?: string;
	}>(),
	{
		emptyTitle: "No drafts to submit",
		emptyReason: "Sales Order drafts appear here until they are submitted.",
	},
);
</script>

<template>
	<div
		class="mx-auto flex w-full max-w-content flex-col gap-4 p-4 md:p-8"
		:data-state="state ?? 'default'"
		data-pattern="inbox"
	>
		<MPageHeader :title="title" :status-line="statusLine">
			<template v-if="count !== undefined" #status>
				<MStatusChip icon="clock" :label="count === 1 ? '1 item' : `${count} items`" />
			</template>
			<template #actions><slot name="actions" /></template>
		</MPageHeader>
		<div v-if="$slots.filters" class="flex flex-wrap gap-2"><slot name="filters" /></div>
		<MStateView v-if="state === 'unavailable'" state="unavailable" :unavailable-what="title" />
		<MStateView v-else-if="state === 'denied'" state="denied" :denied-what="title" />
		<MStateView
			v-else-if="state === 'empty'"
			state="empty"
			:empty-title="emptyTitle"
			:empty-reason="emptyReason"
		/>
		<div v-else-if="state === 'loading'" class="flex flex-col gap-4">
			<MSkeleton v-for="n in 3" :key="n" class="h-32 w-full rounded-md" />
		</div>
		<div v-else class="flex flex-col gap-4"><slot /></div>
	</div>
</template>
