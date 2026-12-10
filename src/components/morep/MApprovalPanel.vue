<script setup lang="ts">
import MCard from "./MCard.vue";
import MKeyValue from "./MKeyValue.vue";
import MBanner from "./MBanner.vue";

// Proposed "Approval panel" (PT-12, PT-13): your limit, budget after approval, who else approves, delegation note.
// Over your limit, Approve is replaced by "Send to someone who can". When you prepared it, Approve is never shown
// and the panel says why (two-person rule).
defineProps<{
	limit?: string;
	budgetAfter?: string;
	otherApprovers?: string;
	delegation?: string;
	overLimit?: boolean;
	ownDocument?: boolean;
}>();
</script>

<template>
	<MCard title="Your approval">
		<MKeyValue
			:items="[
				...(limit ? [{ label: 'Your limit', value: limit }] : []),
				...(budgetAfter ? [{ label: 'Budget after approval', value: budgetAfter }] : []),
				...(otherApprovers ? [{ label: 'Also approves', value: otherApprovers }] : []),
			]"
		/>
		<p v-if="delegation" class="text-caption text-muted">{{ delegation }}</p>
		<MBanner v-if="ownDocument" type="info"
			>You prepared this, so someone else must approve it (two-person rule).</MBanner
		>
		<MBanner v-else-if="overLimit" type="warning"
			>This is over your limit. Send it to someone who can approve it.</MBanner
		>
		<div v-if="$slots.actions" class="flex flex-wrap gap-2"><slot name="actions" /></div>
	</MCard>
</template>
