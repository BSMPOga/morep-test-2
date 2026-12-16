<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import InboxPage from "../../layouts/InboxPage.vue";
import { useAction, useLoad, type ScreenState } from "../../layouts/states";
import {
	MBanner,
	MBulkActionBar,
	MButton,
	MCard,
	MCheckbox,
	MInboxCard,
	MKeyValue,
	MStatusChip,
	showToast,
} from "../../components/morep";
import { flags } from "../../shared/flags";
import { formatMoney, inCurrency } from "../../shared/format";
import { can } from "../../modules/access/access";
import { loadDrafts, SAMPLE_AUTHORITY, SAMPLE_ITEMS, submitDraft, type InboxItem } from "./inbox.api";

// The API has no approvals workflow. Show real Sales Order drafts as drafts to submit; sample approval cards are
// disabled and only appear with the `inbox` preview flag. `?state=` previews states for design review.
const route = useRoute();
const preview = computed(() => route.query.state as ScreenState | undefined);

const drafts = useLoad(loadDrafts);
onMounted(() => void drafts.reload());

const selected = ref<Set<string>>(new Set());

const items = computed<InboxItem[]>(() => [
	...(flags.inbox ? inCurrency(SAMPLE_ITEMS) : []),
	...(drafts.data.value ?? []),
]);
const pageState = computed<"default" | "loading" | "empty" | "denied">(() => {
	if (preview.value === "empty" || preview.value === "loading") return preview.value;
	if (drafts.state.value === "loading") return "loading";
	if (drafts.state.value === "denied") return "denied";
	return items.value.length === 0 ? "empty" : "default";
});
const offline = computed(() => preview.value === "offline" || drafts.state.value === "offline");
const canSubmit = (item: InboxItem) => Boolean(item.real) && can("selling", "submit");

function amount(item: InboxItem) {
	return item.amount && /^\d/.test(item.amount) && item.currency
		? formatMoney(item.amount, item.currency)
		: item.amount;
}
function toggle(id: string, on: boolean) {
	const next = new Set(selected.value);
	if (on) next.add(id);
	else next.delete(id);
	selected.value = next;
}

const action = useAction(async (item: InboxItem) => {
	if (!canSubmit(item) || offline.value) return undefined;
	await submitDraft(item);
	await drafts.reload();
	return true as const;
});
async function submit(item: InboxItem) {
	const result = await action.run(item);
	if (result) showToast(`${item.reference} submitted`);
}
async function submitSelected() {
	for (const item of items.value.filter(
		(candidate) => selected.value.has(candidate.id) && canSubmit(candidate),
	))
		await submit(item);
	selected.value = new Set();
}
const selectable = (item: InboxItem) => canSubmit(item);
</script>

<template>
	<InboxPage
		title="Drafts to submit"
		:count="pageState === 'default' && !flags.inbox ? items.length : undefined"
		:status-line="
			pageState !== 'default'
				? undefined
				: flags.inbox
					? 'Sample approval cards are read-only.'
					: 'Oldest first'
		"
		:state="pageState"
	>
		<template #actions>
			<MButton variant="secondary" disabled>Delegation</MButton>
			<MButton variant="secondary" disabled>Filters</MButton>
			<MButton variant="primary" :disabled="selected.size === 0" @click="submitSelected"
				>Submit selected ({{ selected.size }})</MButton
			>
		</template>
		<MBanner
			v-if="offline"
			type="warning"
			message="You are offline. Reconnect before submitting a document."
		/>
		<MBanner
			v-if="action.failure.value"
			:type="action.failure.value.state === 'blocked' ? 'blocked' : 'warning'"
			:message="action.failure.value.message"
			:reference="action.failure.value.reference"
		/>
		<MBanner
			v-if="preview === 'validation'"
			type="warning"
			message="A send-back reason cannot be recorded until the request-return workflow is available."
		/>
		<div class="flex gap-4">
			<div class="flex min-w-0 flex-[2] flex-col gap-2">
				<MInboxCard
					v-for="item in items"
					:key="item.id"
					:kind="`${item.kind} · ${item.reference}`"
					:amount="amount(item)"
					:title="item.title"
					:meta="item.meta"
					:budget="item.budget"
				>
					<template #flags>
						<MStatusChip v-if="item.flag" :tone="item.flag.tone" :label="item.flag.label" />
					</template>
					<template #actions>
						<MCheckbox
							v-if="selectable(item)"
							:model-value="selected.has(item.id)"
							:aria-label="`Select ${item.reference}`"
							@update:model-value="toggle(item.id, $event)"
						/>
						<MButton
							v-if="item.real"
							variant="secondary"
							:loading="action.pending.value"
							:disabled="!canSubmit(item) || offline"
							@click="submit(item)"
							>Submit</MButton
						>
						<MButton v-if="item.openTo" variant="tertiary" :to="item.openTo">{{ item.openLabel }}</MButton>
					</template>
				</MInboxCard>
			</div>
			<div v-if="flags.inbox" class="flex w-side shrink-0 flex-col gap-4">
				<MCard title="Your authority"><MKeyValue :items="inCurrency(SAMPLE_AUTHORITY)" /></MCard>
			</div>
		</div>
		<MBulkActionBar :count="selected.size" noun="selected" @clear="selected = new Set()" />
	</InboxPage>
</template>
