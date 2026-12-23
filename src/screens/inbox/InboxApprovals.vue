<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import InboxPage from "../../layouts/InboxPage.vue";
import { useAction, useLoad, type ScreenState } from "../../layouts/states";
import {
	MBanner,
	MBulkActionBar,
	MButton,
	MCheckbox,
	MInput,
	MSelect,
	MStatusChip,
	showToast,
} from "../../components/morep";
import { formatMoney } from "../../shared/format";
import { canSubmitDraft, DRAFT_DOCTYPES, loadDrafts, submitDraft, type InboxItem } from "./inbox.api";

// Drafts the user can submit (approvals are on their own page, Home › Approvals). `?state=` previews states for design review.
const route = useRoute();
const router = useRouter();
const preview = computed(() => route.query.state as ScreenState | undefined);

const offset = ref(0);
const limit = 20;
const search = ref("");
const kind = ref("");
const drafts = useLoad(() => loadDrafts(offset.value, limit, search.value, kind.value));
onMounted(() => void drafts.reload());

const selected = ref<Set<string>>(new Set());

const items = computed<InboxItem[]>(() => drafts.data.value?.rows ?? []);
const pageState = computed<"default" | "loading" | "empty" | "denied">(() => {
	if (preview.value === "empty" || preview.value === "loading") return preview.value;
	if (drafts.state.value === "loading") return "loading";
	if (drafts.state.value === "denied") return "denied";
	return items.value.length === 0 ? "empty" : "default";
});
const offline = computed(() => preview.value === "offline" || drafts.state.value === "offline");
const canSubmit = (item: InboxItem) => Boolean(item.real) && canSubmitDraft(item.real!.doctype);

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
function page(next: number) {
	offset.value = next;
	selected.value = new Set();
	void drafts.reload();
}
function filter() {
	offset.value = 0;
	selected.value = new Set();
	void drafts.reload();
}
function open(item: InboxItem) {
	if (item.openTo) void router.push(item.openTo);
}
const selectable = (item: InboxItem) => canSubmit(item);
</script>

<template>
	<InboxPage
		title="Drafts to submit"
		:count="pageState === 'default' ? (drafts.data.value?.total ?? items.length) : undefined"
		:status-line="pageState === 'default' ? 'Oldest first. Approvals are under Home › Approvals.' : undefined"
		:state="pageState"
	>
		<template #filters>
			<div class="w-64">
				<MInput
					kind="search"
					aria-label="Search drafts by reference"
					:model-value="search"
					placeholder="Document reference"
					@update:model-value="
						(value) => {
							search = value;
							filter();
						}
					"
				/>
			</div>
			<div class="w-56">
				<MSelect
					aria-label="Filter drafts by document type"
					:model-value="kind"
					:options="
						DRAFT_DOCTYPES.filter(canSubmitDraft).map((doctype) => ({ value: doctype, label: doctype }))
					"
					placeholder="All document types"
					@update:model-value="
						(value) => {
							kind = value;
							filter();
						}
					"
				/>
			</div>
		</template>
		<template #actions>
			<MButton variant="secondary" to="/app/home/workflow-approvals">Approvals</MButton>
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
		<div class="draft-list">
			<div class="draft-list-head" aria-hidden="true">
				<span></span><span>Document</span><span>Supplier / Customer</span><span>Amount</span
				><span>Status</span><span>Action</span>
			</div>
			<div
				v-for="item in items"
				:key="item.id"
				class="draft-list-row"
				role="link"
				tabindex="0"
				@click="open(item)"
				@keydown.enter="open(item)"
			>
				<div class="draft-select" @click.stop>
					<MCheckbox
						v-if="selectable(item)"
						:model-value="selected.has(item.id)"
						:aria-label="`Select ${item.reference}`"
						@update:model-value="toggle(item.id, $event)"
					/>
				</div>
				<div class="draft-document">
					<strong>{{ item.kind }}</strong>
					<span>{{ item.reference }}</span>
				</div>
				<div class="draft-party">{{ item.party || "—" }}</div>
				<div class="draft-amount">{{ amount(item) || "—" }}</div>
				<div class="draft-status"><MStatusChip tone="neutral" label="Draft" /></div>
				<div class="draft-actions" @click.stop>
					<MStatusChip class="draft-mobile-status" tone="neutral" label="Draft" />
					<MButton
						v-if="item.real"
						variant="secondary"
						:loading="action.pending.value"
						:disabled="!canSubmit(item) || offline"
						@click="submit(item)"
						>Submit</MButton
					>
					<MButton v-if="item.openTo" variant="tertiary" :to="item.openTo">Open</MButton>
				</div>
			</div>
		</div>
		<nav
			v-if="drafts.data.value && drafts.data.value.total > limit"
			aria-label="Pages"
			class="flex items-center justify-end gap-4 text-label text-muted"
		>
			<span
				>{{ offset + 1 }}–{{ Math.min(offset + items.length, drafts.data.value.total) }} of
				{{ drafts.data.value.total }}</span
			>
			<MButton variant="tertiary" :disabled="offset === 0" @click="page(Math.max(0, offset - limit))"
				>Previous</MButton
			>
			<MButton
				variant="tertiary"
				:disabled="offset + limit >= drafts.data.value.total"
				@click="page(offset + limit)"
				>Next</MButton
			>
		</nav>
		<MBulkActionBar :count="selected.size" noun="selected" @clear="selected = new Set()" />
	</InboxPage>
</template>
