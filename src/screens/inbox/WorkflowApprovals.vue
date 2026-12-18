<script setup lang="ts">
import { computed, onMounted } from "vue";
import InboxPage from "../../layouts/InboxPage.vue";
import { useLoad } from "../../layouts/states";
import { MBanner, MButton, MInboxCard, MStatusChip } from "../../components/morep";
import type { ChipTone } from "../../components/morep/MStatusChip.vue";
import WorkflowButtons from "../../components/ui/WorkflowButtons.vue";
import { pendingWorkflow, type WorkflowPending } from "../../modules/documents/documents.api";
import { formatDateTime } from "../../shared/format";
import { recordLink } from "../../shell/links";

// Approvals (classic /desk/approvals): the documents waiting on an action from one of the user's roles under a
// workflow (GET /workflow/actions). Each card takes the action in place, or opens the document.
const list = useLoad(pendingWorkflow, (rows) => rows.length === 0);
onMounted(() => void list.reload());

const rows = computed(() => [...(list.data.value ?? [])].sort((a, b) => a.since.localeCompare(b.since)));
const TONES: Record<string, ChipTone> = {
	Success: "success",
	Warning: "warning",
	Danger: "danger",
	Primary: "info",
	Info: "info",
};
const tone = (row: WorkflowPending) => TONES[row.style ?? ""] ?? "neutral";
const keyOf = (row: WorkflowPending) => `${row.doctype}/${row.name}`;
</script>

<template>
	<InboxPage
		title="Approvals"
		:count="list.state.value === 'default' ? rows.length : undefined"
		:status-line="list.state.value === 'default' ? 'Oldest first' : undefined"
		:state="list.state.value === 'error' || list.state.value === 'offline' ? 'default' : list.state.value"
		empty-title="Nothing waiting for you"
		empty-reason="Documents that need an action from one of your roles appear here."
	>
		<template #actions>
			<MButton :loading="list.loading.value" @click="list.reload()">Refresh</MButton>
		</template>
		<MBanner
			v-if="list.failure.value && list.state.value !== 'denied'"
			type="warning"
			:message="list.failure.value.message"
			:reference="list.failure.value.reference"
		/>
		<MInboxCard
			v-for="row in rows"
			:key="keyOf(row)"
			:kind="`${row.doctype} · ${row.name}`"
			:title="`${row.doctype} ${row.name}`"
			:meta="`Waiting since ${formatDateTime(row.since)}`"
		>
			<template #flags><MStatusChip :tone="tone(row)" :label="row.state" /></template>
			<template #actions>
				<WorkflowButtons :doctype="row.doctype" :name="row.name" @done="list.reload()" />
				<MButton variant="tertiary" :to="recordLink(row.doctype, row.name, '/app')">Open</MButton>
			</template>
		</MInboxCard>
	</InboxPage>
</template>
