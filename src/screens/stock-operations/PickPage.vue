<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import { useAction, useLoad, type ScreenState } from "../../layouts/states";
import {
	MButton,
	MCard,
	MDialog,
	MIcon,
	MInput,
	MStateView,
	MStatusChip,
	MTable,
} from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import type { ChainNode } from "../../components/morep/MDocumentChain.vue";
import { showToast } from "../../components/morep/toast";
import { formatNumber, statusLine } from "../../shared/format";
import { isOn } from "../../shared/flags";
import { can } from "../../modules/access/access";
import {
	deliveryFromPick,
	explain,
	loadPick,
	touched,
	num,
	pickQuantity,
	payloadOf,
	rowsOf,
	str,
	submitPick,
	type PickView,
} from "./stock-operations.api";

// O2C.2.1 Pick an order (and PHONE.8.1 on a 390 px screen): the pick path sorted by bin, what has been picked, and
// the checks. "Pick done" saves the picked quantities and submits the list; "Short pick" does the same with less than
// was asked, after a confirmation. The next step is the dispatch (a delivery note made from the pick list).
const route = useRoute();
const router = useRouter();
const name = computed(() => String(route.params.id ?? ""));

const {
	data,
	failure: loadFailure,
	state: loadState,
	reload,
} = useLoad<PickView>(() => loadPick(name.value));
watch(name, reload);

// Picked quantity per row id, typed by the person (blank = nothing picked yet).
const picked = reactive<Record<string, string>>({});
watch(data, (view) => {
	if (!view) return;
	for (const r of rowsOf(view.doc)) picked[str(r.id)] = num(r.pickedQty) > 0 ? str(r.pickedQty) : "";
});

type PickRow = {
	id: string;
	bin: string;
	item: string;
	toPick: number;
	picked: number;
	batchSerial: string;
	error: string;
};
const submitted = computed(() => (data.value?.doc.docstatus ?? 0) >= 1);
const rows = computed<PickRow[]>(() => {
	const view = data.value;
	if (!view) return [];
	return rowsOf(view.doc)
		.map((r) => {
			const id = str(r.id);
			const toPick = pickQuantity(r);
			const done = submitted.value ? num(r.pickedQty) : num(picked[id]);
			const serials = str(r.serialNos)
				.split(/[\n,]+/)
				.filter(Boolean);
			const batch = view.batches[str(r.batchId)];
			return {
				id,
				bin: view.warehouses[str(r.warehouseId)] ?? "",
				item: view.items[str(r.itemId)] ?? "",
				toPick,
				picked: done,
				batchSerial: batch
					? `Batch ${batch}`
					: serials.length
						? `${serials.length} serial${serials.length === 1 ? "" : "s"}`
						: "",
				error: done > toPick ? `Picked cannot be more than ${formatNumber(toPick, 0)}.` : "",
			};
		})
		.sort((a, b) => a.bin.localeCompare(b.bin));
});
const columns: TableColumn<PickRow>[] = [
	{ key: "bin", label: "Bin", width: "w-20" },
	{ key: "item", label: "Item" },
	{ key: "toPick", label: "To pick", kind: "number", width: "w-20" },
	{ key: "picked", label: "Picked", kind: "number", width: "w-24" },
	{ key: "batchSerial", label: "Batch / serial", width: "w-32" },
	{ key: "status", label: "Status", kind: "status", width: "w-28" },
];
const left = computed(() => rows.value.reduce((n, r) => n + Math.max(r.toPick - r.picked, 0), 0));
const allPicked = computed(() => rows.value.length > 0 && left.value === 0);
const anyPicked = computed(() => rows.value.some((r) => r.picked > 0));
const hasError = computed(() => rows.value.some((r) => r.error));

const body = computed(() => (data.value ? payloadOf(data.value.doc) : {}));
const delivery = computed(() => body.value.purpose !== "Material Transfer");
const dispatchName = ref<string | null>(null);
const done = ref(false);
const queued = ref(false);

const title = computed(() => {
	const v = data.value;
	if (!v) return "Pick an order";
	return `Pick ${v.salesOrder ?? v.doc.name}${v.customer ? ` · ${v.customer}` : ""}`;
});
const status = computed(() => {
	const s = str(body.value.status) || "Draft";
	if (s === "Completed") return { tone: "success" as const, label: "Done" };
	if (submitted.value) return { tone: "success" as const, label: "Picked" };
	return { tone: "info" as const, label: "In progress" };
});
const line = computed(() =>
	data.value
		? statusLine(status.value.label, null, touched(data.value.doc)) +
			(rows.value[0]?.bin ? ` · ${rows.value[0].bin}` : "")
		: undefined,
);
const chain = computed<ChainNode[]>(() => {
	const v = data.value;
	if (!v) return [];
	return [
		...(v.salesOrder
			? [
					{
						job: "Sales order",
						number: v.salesOrder,
						state: "done" as const,
						to: `/app/r/Sales Order/${v.salesOrder}`,
					},
				]
			: []),
		{ job: "Pick list", number: v.doc.name, state: "current" as const },
		...(delivery.value
			? [
					dispatchName.value
						? {
								job: "Dispatch",
								number: dispatchName.value,
								state: "next" as const,
								to: `/app/stock/dispatch/${dispatchName.value}`,
							}
						: { job: "Dispatch", number: "Not created yet", state: "next" as const },
				]
			: []),
	];
});

// Saving and submitting: also makes the delivery note the dispatch screen works on.
async function finish(): Promise<void> {
	const view = data.value!;
	const result = await submitPick(view.doc, Object.fromEntries(rows.value.map((r) => [r.id, r.picked])));
	view.doc = result;
	if (delivery.value) {
		const note = await deliveryFromPick(view.doc.name).catch(() => null);
		dispatchName.value = note?.name ?? null;
	}
	done.value = true;
	showToast(`${view.doc.name} picked.`);
	await reload();
}
const submitAction = useAction(finish);
const failure = computed(
	() => submitAction.failure.value ?? (loadState.value === "default" ? null : loadFailure.value),
);
const confirmShort = ref(false);

async function pickDone() {
	confirmShort.value = false;
	if (hasError.value) return;
	await submitAction.run();
	if (submitAction.failure.value?.state === "offline" && isOn("offlineQueue")) queue();
}
// Offline queue (CAP-26, behind the offlineQueue flag): remember the picked quantities and send when back online.
const QUEUE_KEY = "morep.queue.pick";
function queue() {
	localStorage.setItem(QUEUE_KEY, JSON.stringify({ name: name.value, picked: { ...picked } }));
	queued.value = true;
}
async function replay() {
	const raw = localStorage.getItem(QUEUE_KEY);
	if (!raw || !data.value) return;
	const saved = JSON.parse(raw) as { name: string; picked: Record<string, string> };
	if (saved.name !== name.value) return;
	Object.assign(picked, saved.picked);
	localStorage.removeItem(QUEUE_KEY);
	queued.value = false;
	submitAction.failure.value = null;
	await submitAction.run();
}
onMounted(() => {
	window.addEventListener("online", replay);
	void reload();
});
onBeforeUnmount(() => window.removeEventListener("online", replay));

const state = computed<ScreenState>(() => {
	if (loadState.value !== "default") return loadState.value;
	if (queued.value) return "offline";
	const f = submitAction.failure.value;
	if (f) return f.state === "offline" && !isOn("offlineQueue") ? "error" : f.state;
	if (hasError.value) return "validation";
	if (done.value) return "success";
	return "default";
});
const bannerFailure = computed(() => {
	if (hasError.value && !submitAction.failure.value)
		return { state: "validation" as const, message: "Check the picked quantities.", fieldErrors: [] };
	return explain(failure.value);
});
const canPick = computed(() => can("stock", "submit") || can("stock", "write"));
const open = computed(() => !submitted.value && canPick.value);

const printList = () => window.print();
async function openDispatch() {
	if (!dispatchName.value) {
		const note = await deliveryFromPick(name.value).catch(() => null);
		dispatchName.value = note?.name ?? null;
	}
	if (dispatchName.value) await router.push(`/app/stock/dispatch/${dispatchName.value}`);
}

// Phone: one bin at a time. The current row is the first one with something left to pick.
const current = computed(() => rows.value.find((r) => r.picked < r.toPick));
const position = computed(() => (current.value ? rows.value.indexOf(current.value) + 1 : rows.value.length));
const scanned = ref("");
function confirmCurrent() {
	const row = current.value;
	if (row) picked[row.id] = String(row.toPick);
	scanned.value = "";
}
const nextBin = computed(() => {
	if (!current.value) return "";
	return rows.value[rows.value.indexOf(current.value) + 1]?.bin ?? "";
});
</script>

<template>
	<div>
		<div class="hidden md:block">
			<JobPage
				:title="title"
				:status-line="line"
				:chain="chain"
				:state="state"
				:failure="bannerFailure"
				@retry="reload"
			>
				<template #status>
					<MStatusChip v-if="data" :tone="status.tone" :label="status.label" />
				</template>
				<template #actions>
					<template v-if="data && state !== 'empty'">
						<MButton
							v-if="open"
							:disabled="!anyPicked || allPicked || submitAction.pending.value"
							@click="confirmShort = true"
						>
							Short pick
						</MButton>
						<MButton @click="printList">Print pick list</MButton>
						<MButton
							v-if="open"
							variant="primary"
							:loading="submitAction.pending.value"
							:disabled="!allPicked"
							@click="pickDone"
						>
							Pick done
						</MButton>
						<MButton
							v-else-if="submitted && delivery && can('stock', 'create')"
							variant="primary"
							@click="openDispatch"
						>
							Dispatch
						</MButton>
					</template>
				</template>

				<MStateView
					v-if="state === 'empty'"
					state="empty"
					empty-title="Nothing to pick here"
					empty-reason="This pick list does not exist or has been removed."
				/>
				<template v-else-if="data">
					<NextStepBar
						v-if="state === 'success'"
						:message="`${data.doc.name} is picked.`"
						:next="
							dispatchName
								? { label: 'Dispatch to the customer', to: `/app/stock/dispatch/${dispatchName}` }
								: undefined
						"
					/>
					<MCard title="Pick path (sorted by bin)">
						<MTable :columns="columns" :rows="rows" caption="Pick path" row-key="id">
							<template #cell-picked="{ row }">
								<template v-if="open">
									<label :for="`picked-${row.id}`" class="sr-only">Picked {{ row.item }}</label>
									<MInput
										:id="`picked-${row.id}`"
										v-model="picked[row.id as string]"
										kind="quantity"
										:invalid="!!row.error"
									/>
								</template>
								<template v-else>{{ formatNumber(row.picked as number, 0) }}</template>
							</template>
							<template #cell-status="{ row }">
								<MStatusChip
									v-if="(row.picked as number) >= (row.toPick as number)"
									tone="success"
									label="Done"
								/>
								<MStatusChip
									v-else
									tone="warning"
									:label="`${formatNumber((row.toPick as number) - (row.picked as number), 0)} to go`"
								/>
							</template>
						</MTable>
						<p v-for="r in rows.filter((x) => x.error)" :key="r.id" class="text-caption text-danger">
							{{ r.item }}: {{ r.error }}
						</p>
					</MCard>
				</template>

				<template #side>
					<MCard v-if="data && state !== 'empty'" title="Checks">
						<ul class="flex flex-col gap-2">
							<li
								v-for="r in rows.filter((x) => x.batchSerial.includes('serial'))"
								:key="`s${r.id}`"
								class="flex items-center gap-2 text-label text-ink"
							>
								<MIcon name="check" class="text-success" /> {{ r.batchSerial }} on {{ r.item }}
							</li>
							<li
								v-for="r in rows.filter((x) => x.picked < x.toPick)"
								:key="`l${r.id}`"
								class="flex items-center gap-2 text-label text-ink"
							>
								<MIcon name="alert" />
								<span class="min-w-0 flex-1"
									>{{ formatNumber(r.toPick - r.picked, 0) }} left at {{ r.bin }}</span
								>
								<MStatusChip tone="warning" label="Open" />
							</li>
							<li v-if="allPicked" class="flex items-center gap-2 text-label text-ink">
								<MIcon name="check" class="text-success" /> Everything on the list is picked
							</li>
						</ul>
					</MCard>
				</template>
			</JobPage>
		</div>

		<!-- PHONE.8.1: scan, confirm, next bin -->
		<div class="flex flex-col gap-4 p-4 md:hidden" data-phone-pick>
			<MStateView v-if="loadState === 'loading'" state="loading" />
			<MStateView v-else-if="state === 'empty'" state="empty" empty-title="Nothing to pick here" />
			<template v-else-if="data">
				<div class="flex items-center gap-2">
					<div class="min-w-0 flex-1">
						<h1 class="text-heading text-ink">
							{{ current ? `Next: bin ${current.bin}` : "Everything is picked" }}
						</h1>
						<p v-if="current" class="truncate text-caption text-muted">
							{{ current.item }} · pick {{ formatNumber(current.toPick - current.picked, 0) }}
							<template v-if="current.batchSerial"> · {{ current.batchSerial.toLowerCase() }}</template>
						</p>
					</div>
					<MStatusChip tone="info" :label="`${position} of ${rows.length}`" />
				</div>
				<div
					class="flex min-h-touch flex-col items-center justify-center gap-4 rounded-lg bg-navy p-8 text-surface-0"
				>
					<MIcon name="scan" :size="24" />
					<p class="text-label">Scan the bin, then the item</p>
					<MInput v-if="open && current" v-model="scanned" kind="scan" placeholder="Or type the bin" />
				</div>
				<MCard>
					<dl class="grid grid-cols-2 gap-2 text-label">
						<dt class="text-muted">Picked so far</dt>
						<dd class="text-ink">
							{{
								formatNumber(
									rows.reduce((n, r) => n + r.picked, 0),
									0,
								)
							}}
							of
							{{
								formatNumber(
									rows.reduce((n, r) => n + r.toPick, 0),
									0,
								)
							}}
						</dd>
						<dt class="text-muted">Next bin</dt>
						<dd class="text-ink">{{ nextBin || "None" }}</dd>
					</dl>
				</MCard>
				<p v-if="bannerFailure && state !== 'default'" class="text-label text-danger" role="alert">
					{{ bannerFailure.message }}
				</p>
				<MButton v-if="open && current" variant="primary" size="touch" block @click="confirmCurrent">
					Confirm {{ formatNumber(current.toPick - current.picked, 0) }} picked
				</MButton>
				<MButton
					v-else-if="open"
					variant="primary"
					size="touch"
					block
					:loading="submitAction.pending.value"
					@click="pickDone"
				>
					Pick done
				</MButton>
			</template>
		</div>

		<MDialog
			v-model:open="confirmShort"
			title="Pick less than asked?"
			:description="`${formatNumber(left, 0)} will stay unpicked. The sales order keeps waiting for it.`"
		>
			<div class="flex justify-end gap-2">
				<MButton variant="tertiary" @click="confirmShort = false">Keep picking</MButton>
				<MButton variant="primary" @click="pickDone">Short pick</MButton>
			</div>
		</MDialog>
	</div>
</template>
