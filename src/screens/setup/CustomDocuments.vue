<script setup lang="ts">
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MCard, MEmptyState, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { useLoad } from "../../layouts/states";
import { can } from "../../modules/access/access";
import { customDocumentsPath, listCustomDoctypes } from "../../modules/customization/customization";
import type { CustomDocTypeSummary } from "../../shared/customization";

// Custom documents (classic /desk/custom): the company's own document types. Each opens its list and records.
type Row = CustomDocTypeSummary & Record<string, unknown>;
const { data, state, failure, reload } = useLoad(
	async () => (await listCustomDoctypes()).filter((row) => !row.isChildTable) as Row[],
);
void reload();
const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
const columns: TableColumn<Row>[] = [
	{ key: "name", label: "Document type", to: (row) => `${customDocumentsPath}/${row.slug}` },
	{ key: "module", label: "Module", value: (row) => label(row.module) },
	{ key: "isSubmittable", label: "Submitted", value: (row) => (row.isSubmittable ? "Yes" : "No") },
];
</script>

<template>
	<JobPage
		title="Custom documents"
		status-line="Document types your company made"
		:state="state === 'empty' ? 'default' : state"
		:failure="failure"
		@retry="reload"
	>
		<template #actions>
			<MButton
				v-if="can('core', 'create')"
				variant="primary"
				icon="plus"
				to="/app/settings/records/custom-doctype/new"
				>New document type</MButton
			>
		</template>
		<MCard>
			<div class="overflow-x-auto">
				<MTable :columns="columns" :rows="data ?? []" row-key="name">
					<template #empty>
						<MEmptyState
							title="No custom document types yet"
							reason="Make one under Custom document types; its records appear here."
						/>
					</template>
				</MTable>
			</div>
		</MCard>
	</JobPage>
</template>
