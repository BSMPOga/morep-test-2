<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import {
	MBanner,
	MButton,
	MCard,
	MEmptyState,
	MField,
	MInput,
	MSelect,
	MTable,
} from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { useAction, useLoad } from "../../layouts/states";
import { can } from "../../modules/access/access";
import {
	customDocumentsPath,
	loadCustomDoctype,
	type CustomDoctype,
} from "../../modules/customization/customization";
import { createDocument, pageDocuments, type DocumentRow } from "../../modules/documents/documents.api";
import { formatDate } from "../../shared/format";

// One custom DocType's list (classic /desk/custom/:slug): its in-list-view fields, search by ID, status, paging,
// and New, which makes a draft and opens it.
const PAGE = 20;
const STATUS = ["Draft", "Submitted", "Cancelled"];
const route = useRoute();
const router = useRouter();
const slug = computed(() => String(route.params.slug));
const type = ref<CustomDoctype | null>(null);
const search = ref("");
const status = ref("");
const offset = ref(0);

type Row = DocumentRow & Record<string, unknown>;
const list = useLoad(async () => {
	if (type.value?.summary.slug !== slug.value) type.value = await loadCustomDoctype(slug.value);
	if (!type.value) return null;
	const docstatus = STATUS.indexOf(status.value);
	return pageDocuments(type.value.summary.name, {
		limit: PAGE,
		offset: offset.value,
		name: search.value.trim() || undefined,
		docstatus: docstatus < 0 ? undefined : docstatus,
	});
});
watch(
	slug,
	() => {
		offset.value = 0;
		void list.reload();
	},
	{ immediate: true },
);
let timer: ReturnType<typeof setTimeout> | undefined;
watch([search, status], () => {
	clearTimeout(timer);
	timer = setTimeout(() => {
		offset.value = 0;
		void list.reload();
	}, 250);
});
const page = (to: number) => {
	offset.value = to;
	void list.reload();
};

const title = computed(() => type.value?.summary.name ?? "Custom documents");
const rows = computed(() => (list.data.value?.rows ?? []) as Row[]);
const total = computed(() => list.data.value?.total ?? 0);
const open = (row: Row) => `${customDocumentsPath}/${slug.value}/${encodeURIComponent(row.name)}`;
const columns = computed<TableColumn<Row>[]>(() => [
	{ key: "name", label: "ID", kind: "code", to: open },
	...(type.value?.listFields ?? []).map((def): TableColumn<Row> => ({
		key: `payload.${def.fieldname}`,
		label: def.label,
		kind:
			def.fieldtype === "Int" || def.fieldtype === "Float" || def.fieldtype === "Currency"
				? "number"
				: "text",
		value: (row) => {
			const value = row.payload?.[def.fieldname];
			if (value === null || value === undefined) return "";
			if (def.fieldtype === "Check") return value ? "Yes" : "No";
			if (def.fieldtype === "Date") return formatDate(String(value));
			return String(value);
		},
	})),
	...(type.value?.summary.isSubmittable
		? [{ key: "docstatus", label: "Status", value: (row: Row) => STATUS[row.docstatus] ?? "" }]
		: []),
	{ key: "createdAt", label: "Created", value: (row) => formatDate(row.createdAt) },
]);
const statusOptions = STATUS.map((value) => ({ value, label: value }));
const canCreate = computed(() => Boolean(type.value) && can(type.value!.summary.module, "create"));

const create = useAction(async () => {
	const doc = await createDocument(type.value!.summary.name);
	await router.push(`${customDocumentsPath}/${slug.value}/${encodeURIComponent(doc.name)}`);
	return doc;
});
const pageState = computed(() => {
	if (list.state.value === "loading") return "loading" as const;
	if (!list.failure.value && list.data.value === null) return "empty" as const;
	return list.state.value === "empty" ? ("default" as const) : list.state.value;
});
</script>

<template>
	<JobPage
		:title="title"
		:status-line="type?.meta.doctype?.description ?? undefined"
		:state="pageState"
		:failure="list.failure.value"
		@retry="list.reload"
	>
		<template #actions>
			<MButton variant="tertiary" :to="customDocumentsPath">All custom documents</MButton>
			<MButton
				v-if="canCreate"
				variant="primary"
				icon="plus"
				:loading="create.pending.value"
				@click="create.run()"
				>New {{ type?.summary.name }}</MButton
			>
		</template>
		<MBanner v-if="create.failure.value" type="blocked" :message="create.failure.value.message" />
		<MEmptyState
			v-if="pageState === 'empty'"
			title="This custom document type does not exist"
			reason="It may have been renamed or removed. Open Custom documents to pick another."
		/>
		<MCard v-else>
			<div class="grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
				<MField v-slot="f" label="Search by ID">
					<MInput v-model="search" :id="f.id" kind="search" />
				</MField>
				<MField v-if="type?.summary.isSubmittable" v-slot="f" label="Status">
					<MSelect v-model="status" :id="f.id" :options="statusOptions" placeholder="Any" />
				</MField>
			</div>
			<div class="overflow-x-auto">
				<MTable :columns="columns" :rows="rows" :loading="list.loading.value">
					<template #empty>
						<MEmptyState
							:title="`No ${title} yet`"
							:reason="canCreate ? `Use New ${title} to add the first one.` : 'Nothing matches.'"
						/>
					</template>
				</MTable>
			</div>
			<div v-if="total > PAGE" class="flex flex-wrap items-center gap-3 text-sm text-muted">
				<MButton :disabled="offset === 0" @click="page(offset - PAGE)">Previous</MButton>
				<span>{{ offset + 1 }}–{{ Math.min(offset + PAGE, total) }} of {{ total }}</span>
				<MButton :disabled="offset + PAGE >= total" @click="page(offset + PAGE)">Next</MButton>
			</div>
		</MCard>
	</JobPage>
</template>
