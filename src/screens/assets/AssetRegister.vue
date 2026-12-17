<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import ListPage from "../../layouts/ListPage.vue";
import { MButton, MStatusChip } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { formatMoney, formatDate } from "../../shared/format";
import { can } from "../../modules/access/access";
import { company } from "../../shell/me";
import { useLoad } from "../../layouts/states";
import { assetCosts, pageAssets } from "./assets.api";
import { assetStatusView, IN_USE, DISPOSED, isoToday, sumMoney } from "./assets";

// FA.1.1 See the asset register: every asset with its cost, book value and status, and what it is worth in total.
const router = useRouter();
const LIMIT = 20;
const offset = ref(0);
const costs = ref<Record<string, string>>({});
const currency = computed(() => company.value?.currency ?? "CAD");

const register = useLoad(
	async () => {
		const page = await pageAssets(offset.value, LIMIT);
		costs.value = await assetCosts(page.rows.map((r) => r.name));
		return page;
	},
	(page) => page.total === 0,
);
// The totals above the table read every asset, not just this page, a page of 200 at a time.
const totals = useLoad(async () => {
	const first = await pageAssets(0, 200);
	const rest = await Promise.all(
		Array.from({ length: Math.ceil(first.total / 200) - 1 }, (_, i) => pageAssets((i + 1) * 200, 200)),
	);
	return [first, ...rest].flatMap((page) => page.rows);
});

onMounted(() => {
	void register.reload();
	void totals.reload();
});

function go(to: number) {
	offset.value = to;
	void register.reload();
}

// The column header carries the currency, so cells drop only its symbol (a minus sign stays).
const symbol = computed(() => formatMoney("0", currency.value).replace(/0\.00$/, ""));
const bare = (value: string) => formatMoney(value, currency.value).replace(symbol.value, "");

type Line = Record<string, unknown> & {
	name: string;
	status: string;
	code: string;
};
const rows = computed<Line[]>(() =>
	(register.data.value?.rows ?? []).map((r): Line => ({
		...r,
		code: r.name,
		cost: costs.value[r.name] ? bare(costs.value[r.name]) : "",
		book: r.valueAfterDepreciation ? bare(r.valueAfterDepreciation) : "",
	})),
);

const columns = computed<TableColumn<Line>[]>(() => [
	{
		key: "code",
		label: "Asset",
		kind: "code" as const,
		width: "w-44",
		to: (r: Line) => `/app/r/Asset/${r.name}`,
	},
	{ key: "assetName", label: "Name" },
	{ key: "location", label: "Location" },
	{ key: "cost", label: `Cost ${symbol.value}`, kind: "number" as const, width: "w-36" },
	{ key: "book", label: `Book value ${symbol.value}`, kind: "number" as const, width: "w-36" },
	{ key: "status", label: "Status", kind: "status" as const, width: "w-48" },
]);

const live = computed(() =>
	(totals.data.value ?? []).filter((r) => r.docstatus === 1 && !DISPOSED.has(r.status)),
);
const inUse = computed(() => live.value.filter((r) => IN_USE.has(r.status)).length);
const netBook = computed(() => sumMoney(live.value.map((r) => r.valueAfterDepreciation)));
const subtitle = computed(
	() => `Net book value ${formatMoney(netBook.value, currency.value)} at ${formatDate(isoToday())}`,
);
</script>

<template>
	<ListPage
		title="Assets"
		noun="assets"
		:columns="columns"
		:rows="rows"
		:total="register.data.value?.total"
		:offset="offset"
		:limit="LIMIT"
		:state="register.state.value"
		:failure="register.failure.value"
		empty-title="No assets yet"
		empty-reason="Register an asset from a supplier invoice to start depreciating it."
		row-key="name"
		@page="go"
		@retry="register.reload()"
		@row-click="(r: Line) => router.push(`/app/r/Asset/${r.name}`)"
	>
		<template #actions>
			<MButton v-if="can('assets', 'submit')" to="/app/assets/depreciation"
				>Run {{ new Date().toLocaleString("en-GB", { month: "long" }) }} depreciation</MButton
			>
			<MButton v-if="can('assets', 'create')" variant="primary" to="/app/assets/new"
				>Register an asset</MButton
			>
		</template>
		<template v-if="register.state.value !== 'denied'" #filters>
			<MStatusChip v-if="totals.data.value" tone="info" :label="`${inUse} in use`" />
			<p v-if="totals.data.value" class="text-label text-muted">{{ subtitle }}</p>
		</template>
		<template #cell-status="{ row }">
			<MStatusChip :tone="assetStatusView(row.status).tone" :label="assetStatusView(row.status).label" />
		</template>
	</ListPage>
</template>
