<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import ListPage from "../../layouts/ListPage.vue";
import { MButton } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { pageMasters } from "../../modules/masters/masters.api";
import { useLoad } from "../../layouts/states";
import type { MasterRow } from "../../modules/masters/masters.api";
import { useRouter } from "vue-router";

const router = useRouter();
const limit = 20;
const offset = ref(0);
const { data, state, failure, reload } = useLoad(
	async () => pageMasters("Supplier", { limit, offset: offset.value, order: "name" }),
	(value) => value.rows.length === 0,
);
onMounted(reload);
const rows = computed(() => data.value?.rows ?? []);
const columns: TableColumn<MasterRow>[] = [
	{ key: "name", label: "Supplier", kind: "code" },
	{ key: "supplierType", label: "Supplier type" },
	{ key: "country", label: "Country" },
];
const page = (next: number) => {
	offset.value = next;
	void reload();
};
</script>

<template>
	<ListPage
		title="Suppliers"
		noun="suppliers"
		:columns="columns"
		:rows="rows"
		:total="data?.total"
		:offset="offset"
		:limit="limit"
		row-key="id"
		:state="state"
		:failure="failure"
		empty-title="No suppliers yet"
		empty-reason="Supplier records appear here when they are added."
		@page="page"
		@retry="reload"
		@row-click="(row) => router.push(`/app/buying/suppliers/${encodeURIComponent(row.id)}`)"
	>
		<template #actions>
			<MButton variant="primary" to="/app/buying/supplier-onboarding">Onboard supplier</MButton>
		</template>
	</ListPage>
</template>
