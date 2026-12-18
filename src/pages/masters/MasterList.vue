<script setup lang="ts">
import { Button } from "frappe-ui";
import { formatDate, formatDateTime } from "../../shared/format";
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import DeskHeader from "../../desk/DeskHeader.vue";
import ListView, { type ListQuery } from "../../desk/ListView.vue";
import TreeView, { type TreeRow } from "../../desk/TreeView.vue";
import { ApiError } from "../../api/client";
import { can } from "../../modules/access/access";
import { masterFor } from "../../modules/masters/definitions";
import { pageMasters, type MasterRow } from "../../modules/masters/masters.api";
import ListPage from "../../layouts/ListPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MInput from "../../components/morep/MInput.vue";
import MSelect from "../../components/morep/MSelect.vue";
import MField from "../../components/morep/MField.vue";
import type { TableColumn } from "../../components/morep/MTable.vue";

// The list of one setup master, a page at a time from the server. Tree masters (accounts, cost centers,
// warehouses, item groups) open as a tree, as ERPNext does, with a switch to the plain list.
const route = useRoute();
const router = useRouter();
const appRoute = computed(() => route.path.startsWith("/app/"));
const definition = computed(() => masterFor(String(route.meta.doctype))!);
const listPath = computed(() => String(route.meta.listPath ?? definition.value.path));
const rows = ref<MasterRow[]>([]);
const total = ref(0);
const loading = ref(true);
const error = ref<string | null>(null);
const treeView = ref(Boolean(definition.value.parentField) && route.meta.listView !== true);
// Bumped to read the tree again from the top.
const treeVersion = ref(0);
let query: ListQuery = { filters: {}, newestFirst: true, pageSize: 20 };
let latest = 0;

// Employees show the assets assigned to them (each asset's custodian).
const assigned = ref<Map<string, string>>(new Map());
watch(
	() => definition.value.doctype,
	async (doctype) => {
		assigned.value = new Map();
		if (doctype !== "Employee") return;
		const { assetsByCustodian } = await import("../../screens/assets/assets.api");
		assigned.value = await assetsByCustodian().catch(() => new Map());
	},
	{ immediate: true },
);

// Yes/No for flags, so the list reads like ERPNext's and the Yes/No filters match.
const display = computed<Record<string, unknown>[]>(() =>
	rows.value.map((row) => ({
		...(definition.value.doctype === "Employee"
			? { assignedAssets: assigned.value.get(String(row.id)) ?? "" }
			: {}),
		...Object.fromEntries(
			Object.entries(row).map(([key, value]) => [
				key,
				typeof value === "boolean"
					? value
						? "Yes"
						: "No"
					: typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)
						? formatDateTime(value)
						: typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
							? formatDate(value)
							: value,
			]),
		),
	})),
);

// `append` reads the next page after the rows shown; otherwise the first page replaces them.
async function load(append = false) {
	const request = ++latest;
	loading.value = true;
	error.value = null;
	try {
		const page = await pageMasters(definition.value.doctype, {
			offset: append ? rows.value.length : 0,
			limit: query.pageSize,
			order: query.newestFirst ? "newest" : "oldest",
			filters: query.filters,
		});
		if (request !== latest) return;
		const shown = new Set(append ? rows.value.map((row) => row.id) : []);
		rows.value = [...(append ? rows.value : []), ...page.rows.filter((row) => !shown.has(row.id))];
		total.value = page.total;
	} catch (cause) {
		if (request === latest)
			error.value = cause instanceof ApiError ? cause.message : "Could not load the list.";
	} finally {
		if (request === latest) loading.value = false;
	}
}

function onQuery(next: ListQuery) {
	query = next;
	void load();
}

const loadLevel = async (parent: string, offset: number) =>
	(await pageMasters(definition.value.doctype, { parent, offset, limit: 200, order: "name" })) as {
		rows: TreeRow[];
		total: number;
	};

const open = (id: string) => router.push(`${listPath.value}/${encodeURIComponent(id)}`);
const create = () => router.push(`${listPath.value}/new`);
const canCreate = computed(() => can(definition.value.resource, "create"));
const appFilters = reactive<Record<string, string>>({});
const appColumns = computed<TableColumn<MasterRow>[]>(
	() =>
		definition.value.columns.map((column) => ({
			key: column.key,
			label: column.label,
			kind: column.key === "name" ? "code" : "text",
		})) as TableColumn<MasterRow>[],
);
const appRows = computed(() => display.value as unknown as MasterRow[]);
const appState = computed(() => (loading.value ? "loading" : error.value ? "error" : "default"));
const appFailure = computed(() =>
	error.value ? { state: "error" as const, message: error.value, fieldErrors: [] } : null,
);
watch(
	appFilters,
	() => {
		if (!appRoute.value) return;
		query.filters = { ...appFilters };
		void load();
	},
	{ deep: true },
);

watch([definition, () => route.meta.listView], () => {
	treeView.value = Boolean(definition.value.parentField) && route.meta.listView !== true;
	rows.value = [];
	total.value = 0;
	if (appRoute.value) void load();
});
onMounted(() => {
	if (appRoute.value) void load();
});
</script>

<template>
	<ListPage
		v-if="appRoute"
		:title="String(route.meta.title ?? definition.label)"
		:noun="definition.label.toLowerCase()"
		:columns="appColumns"
		:rows="appRows"
		:total="total"
		row-key="id"
		:state="appState"
		:failure="appFailure"
		:empty-title="`No ${definition.label.toLowerCase()} yet`"
		:empty-reason="definition.description"
		@retry="load()"
		@row-click="(row) => open(String(row.id))"
	>
		<template #actions>
			<MButton v-if="canCreate" variant="primary" @click="create">Add {{ definition.doctype }}</MButton>
		</template>
		<template #filters>
			<MField
				v-for="filter in definition.filters ?? []"
				v-slot="field"
				:key="filter.key"
				:label="filter.label"
			>
				<MSelect
					v-if="filter.options"
					v-model="appFilters[filter.key]"
					:id="field.id"
					:options="[{ value: '', label: 'All' }, ...filter.options]"
					:described-by="field.describedBy"
				/>
				<MInput
					v-else
					v-model="appFilters[filter.key]"
					:id="field.id"
					:described-by="field.describedBy"
					placeholder="Filter"
				/>
			</MField>
		</template>
	</ListPage>
	<template v-else-if="treeView">
		<DeskHeader :title="definition.label">
			<template #actions>
				<Button variant="subtle" @click="treeView = false">
					<template #prefix><span class="lucide-list size-4" aria-hidden="true" /></template>
					List View
				</Button>
				<Button variant="subtle" aria-label="Refresh" @click="treeVersion++">
					<template #icon><span class="lucide-refresh-cw size-4" aria-hidden="true" /></template>
				</Button>
				<Button v-if="canCreate" variant="solid" @click="create">
					<template #prefix><span class="lucide-plus size-4" aria-hidden="true" /></template>
					Add {{ definition.doctype }}
				</Button>
			</template>
		</DeskHeader>
		<div class="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-3">
			<TreeView
				:key="`${definition.doctype}-${treeVersion}`"
				:load="loadLevel"
				:label="definition.label"
				@open="open"
			/>
		</div>
	</template>
	<ListView
		v-else
		:key="definition.doctype"
		:title="definition.label"
		:doctype-label="definition.doctype"
		:columns="definition.columns"
		:rows="display"
		:total="total"
		row-key="id"
		:filters="definition.filters"
		:loading="loading"
		:error="error"
		:can-create="canCreate"
		:empty-icon="definition.icon"
		:empty-description="definition.description"
		@create="create"
		@refresh="load()"
		@query="onQuery"
		@more="load(true)"
		@open="(row) => open(String(row.id))"
	>
		<template v-if="definition.parentField" #toolbar>
			<Button variant="subtle" @click="treeView = true">
				<template #prefix><span class="lucide-list-tree size-4" aria-hidden="true" /></template>
				Tree View
			</Button>
		</template>
	</ListView>
</template>
