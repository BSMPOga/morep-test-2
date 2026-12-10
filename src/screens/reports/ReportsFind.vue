<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import ReportPage from "../../layouts/ReportPage.vue";
import { MButton, MCard, MEmptyState, MField, MInput, MStatusChip, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { isOn } from "../../shared/flags";
import { QUESTIONS, searchCatalog, type CatalogEntry } from "./reports.api";

// REP.1.1: find a report by the question it answers. Typing narrows the questions to the reports that match; the
// natural-language "Ask a question" is held back behind the askQuestion flag (REP.1.3 is not built).
const query = ref("");
const groups = computed(() => {
	const matched = new Set(searchCatalog(query.value).map((entry) => entry.slug));
	return QUESTIONS.map((group) => ({
		question: group.question,
		reports: group.reports.filter((entry) => matched.has(entry.slug)),
	}))
		.filter((group) => group.reports.length > 0)
		.map((group) => ({ ...group, count: String(group.reports.length) }));
});
const total = computed(() => groups.value.reduce((sum, group) => sum + group.reports.length, 0));
type Row = (typeof groups.value)[number] & Record<string, unknown>;
const columns: TableColumn<Row>[] = [
	{ key: "question", label: "Question", width: "w-96" },
	{ key: "count", label: "Reports", kind: "number", width: "w-24" },
	{ key: "reports", label: "Reports in it" },
];
const rows = computed(() => groups.value as Row[]);
const reportsOf = (row: Row) => row.reports as CatalogEntry[];
</script>

<template>
	<ReportPage
		title="Report catalogue"
		definition="Grouped by the question they answer · only reports you can run are listed"
	>
		<template #actions>
			<MButton v-if="isOn('askQuestion')" to="/app/reports/ask">Ask a question</MButton>
			<MButton variant="primary" to="/app/reports/stock-balance">Open Stock Balance</MButton>
		</template>
		<MCard title="Questions">
			<template #actions><MStatusChip tone="info" :label="`${total} reports`" /></template>
			<div class="max-w-content">
				<MField v-slot="f" label="What do you want to know?">
					<MInput
						:id="f.id"
						v-model="query"
						kind="search"
						placeholder="For example: who owes us money"
						:described-by="f.describedBy"
					/>
				</MField>
			</div>
			<MTable :columns="columns" :rows="rows" row-key="question" caption="Questions">
				<template #cell-reports="{ row }">
					<span v-for="(entry, index) in reportsOf(row as Row)" :key="entry.slug"
						><RouterLink :to="`/app/reports/${entry.slug}`" class="text-brand hover:underline">{{
							entry.title
						}}</RouterLink
						><span v-if="index < reportsOf(row as Row).length - 1">, </span></span
					>
				</template>
				<template #empty>
					<MEmptyState
						title="No report answers that yet"
						:reason="`Nothing matches “${query}”. Try fewer words, such as “stock” or “owe”.`"
					/>
				</template>
			</MTable>
		</MCard>
	</ReportPage>
</template>
