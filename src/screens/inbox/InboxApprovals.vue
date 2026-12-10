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
import { formatMoney } from "../../shared/format";
import { loadDrafts, SAMPLE_AUTHORITY, SAMPLE_ITEMS, submitDraft, type InboxItem } from "./inbox.api";

// INBOX.1 (Figma 20:5 and its state frames): what waits on the person. Real items are draft documents awaiting
// submit; the design's sample items show with the `inbox` flag. `?state=` previews a state for design review.
const route = useRoute();
const preview = computed(() => route.query.state as ScreenState | undefined);

const drafts = useLoad(loadDrafts);
onMounted(() => void drafts.reload());

const done = ref<Set<string>>(new Set());
const waiting = ref<Set<string>>(new Set());
const selected = ref<Set<string>>(new Set());
const queued = ref<Set<string>>(new Set());

const items = computed<InboxItem[]>(() =>
	[...(flags.inbox ? SAMPLE_ITEMS : []), ...(drafts.data.value ?? [])].filter((i) => !done.value.has(i.id)),
);
const pageState = computed<"default" | "loading" | "empty" | "denied">(() => {
	if (preview.value === "empty" || preview.value === "loading") return preview.value;
	if (drafts.state.value === "loading") return "loading";
	if (drafts.state.value === "denied") return "denied";
	return items.value.length === 0 ? "empty" : "default";
});
const offline = computed(() => preview.value === "offline" || drafts.state.value === "offline");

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
	if (offline.value && flags.offlineQueue) {
		queued.value = new Set(queued.value).add(item.id);
		return "queued" as const;
	}
	if (item.real) await submitDraft(item);
	done.value = new Set(done.value).add(item.id);
	return "done" as const;
});
async function approve(item: InboxItem) {
	const result = await action.run(item);
	if (result === "done") showToast(`${item.reference} ${item.real ? "submitted" : "approved"}`);
	if (result === "queued") showToast(`${item.reference} is queued until you are back online`);
}
function sendOn(item: InboxItem) {
	waiting.value = new Set(waiting.value).add(item.id);
	showToast(`${item.reference} sent to ${item.sendTo}`);
}
function reject(item: InboxItem) {
	done.value = new Set(done.value).add(item.id);
	showToast(`${item.reference}: ${item.rejectLabel.toLowerCase()}`);
}
async function approveSelected() {
	for (const item of items.value.filter((i) => selected.value.has(i.id) && !i.overLimit)) await approve(item);
	selected.value = new Set();
}
const selectable = (item: InboxItem) => !item.overLimit && !waiting.value.has(item.id);
</script>

<template>
	<InboxPage
		title="Waiting on you"
		:count="pageState === 'default' ? items.length : undefined"
		:status-line="
			pageState !== 'default'
				? undefined
				: flags.inbox
					? 'Oldest waiting since 7 Dec 2026, 08:14 · sorted by need date'
					: 'Oldest first'
		"
		:state="pageState"
	>
		<template #actions>
			<MButton variant="secondary" disabled>Delegation</MButton>
			<MButton variant="secondary" disabled>Filters</MButton>
			<MButton variant="primary" :disabled="selected.size === 0" @click="approveSelected"
				>Approve selected ({{ selected.size }})</MButton
			>
		</template>
		<MBanner
			v-if="offline"
			type="warning"
			message="You are offline. Approvals are queued and sent when you are back."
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
			message="Add a reason before you reject this request."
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
						<MStatusChip v-if="waiting.has(item.id)" tone="waiting" :label="`Waiting on ${item.sendTo}`" />
						<MStatusChip v-if="queued.has(item.id)" tone="waiting" label="Queued, offline" />
					</template>
					<template #actions>
						<MCheckbox
							v-if="selectable(item)"
							:model-value="selected.has(item.id)"
							:aria-label="`Select ${item.reference}`"
							@update:model-value="toggle(item.id, $event)"
						/>
						<MButton
							v-if="item.overLimit"
							variant="secondary"
							:disabled="waiting.has(item.id)"
							@click="sendOn(item)"
							>Send to {{ item.sendTo }}</MButton
						>
						<MButton v-else variant="secondary" :loading="action.pending.value" @click="approve(item)">{{
							item.approveLabel
						}}</MButton>
						<MButton variant="tertiary" @click="reject(item)">{{ item.rejectLabel }}</MButton>
						<MButton variant="tertiary" disabled>Ask a question</MButton>
						<MButton variant="tertiary" :to="item.openTo" :disabled="!item.openTo">{{
							item.openLabel
						}}</MButton>
					</template>
				</MInboxCard>
			</div>
			<div v-if="flags.inbox" class="flex w-side shrink-0 flex-col gap-4">
				<MCard title="Your authority"><MKeyValue :items="SAMPLE_AUTHORITY" /></MCard>
			</div>
		</div>
		<MBulkActionBar :count="selected.size" noun="selected" @clear="selected = new Set()" />
	</InboxPage>
</template>
