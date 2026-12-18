<script setup lang="ts">
import { computed } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { can } from "../../modules/access/access";
import { MASTERS } from "../../modules/masters/definitions";

// SET.5.1 Edit setup records: every master without its own job screen, grouped by module. Each type opens its
// list and form. Import opens Data import; Export opens the Report builder (CSV). The groups come from the masters
// the API serves, so the count is exact.
const label = (resource: string) => resource.charAt(0).toUpperCase() + resource.slice(1);
const groups = computed(() => {
	const by = new Map<string, typeof MASTERS>();
	for (const master of MASTERS.filter((m) => can(m.resource, "read"))) {
		const key = label(master.resource);
		by.set(key, [...(by.get(key) ?? []), master]);
	}
	return [...by.entries()]
		.map(([module, types]) => ({ module, types: [...types].sort((a, b) => a.label.localeCompare(b.label)) }))
		.sort((a, b) => a.module.localeCompare(b.module));
});
type Group = (typeof groups.value)[number];
const columns: TableColumn<Group>[] = [
	{ key: "module", label: "Module", width: "w-48" },
	{ key: "types", label: "Record types", wrap: true },
	{
		key: "count",
		label: "Count",
		kind: "number",
		width: "w-24",
		value: (group) => String(group.types.length),
	},
];
const total = computed(() => groups.value.reduce((sum, group) => sum + group.types.length, 0));
</script>

<template>
	<JobPage
		title="Setup records"
		subtitle="Every master without its own job screen lives here, grouped by module; each opens a Morep list and a simple form."
		:state="total === 0 ? 'empty' : 'default'"
	>
		<template #status>
			<MStatusChip tone="info" :label="`${total} record types`" />
		</template>
		<template #actions>
			<MButton to="/app/settings/data-import" icon="upload">Import</MButton>
			<MButton to="/app/reports/builder" icon="download">Export</MButton>
		</template>
		<MCard title="Record types by module">
			<MTable :columns="columns" :rows="groups" row-key="module" caption="Record types by module">
				<template #cell-types="{ row }">
					<template v-for="(type, i) in row.types" :key="type.doctype">
						<router-link
							:to="`/app/l/${encodeURIComponent(type.doctype)}`"
							class="text-brand hover:underline"
							>{{ type.label }}</router-link
						><span v-if="i < row.types.length - 1">, </span>
					</template>
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
