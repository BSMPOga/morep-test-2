<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { MButton, MCheckbox, MDialog, MField, MInput, MStatusChip } from "../../components/morep";
import { showToast } from "../../components/morep/toast";
import { toFailure } from "../../layouts/states";
import { savedReport, saveReport } from "../../modules/reports/report-builder.api";
import type { CustomReportSettings, SavedReport } from "../../shared/reports";

// A built-in report's Columns and Save as (classic SaveAsBar, Frappe's Custom Report). `?report=<id>` applies a
// saved variant: its filters (through `apply`) and its hidden columns.
const props = defineProps<{
	slug: string;
	columns: { key: string; label: string }[];
	filters: Record<string, unknown>;
}>();
const emit = defineEmits<{ apply: [filters: Record<string, unknown>] }>();
const hidden = defineModel<string[]>("hidden", { required: true });
const route = useRoute();
const router = useRouter();
const saved = ref<SavedReport | null>(null);
const picking = ref(false);
const naming = ref(false);
const name = ref("");
const busy = ref(false);
const error = ref<string | null>(null);

const show = (key: string, on: boolean) =>
	(hidden.value = on ? hidden.value.filter((k) => k !== key) : [...hidden.value, key]);

function startNaming() {
	name.value = saved.value ? `${saved.value.name} (copy)` : "";
	error.value = null;
	naming.value = true;
}

async function save() {
	if (!name.value.trim()) return;
	busy.value = true;
	error.value = null;
	try {
		saved.value = await saveReport({
			reportName: name.value.trim(),
			reportType: "Custom Report",
			referenceReport: props.slug,
			settings: { filters: props.filters, hiddenColumns: hidden.value },
			roleIds: [],
		});
		naming.value = false;
		await router.replace({ query: { ...route.query, report: saved.value.id } });
		showToast(`${saved.value.name} saved. Find it in Saved reports.`);
	} catch (cause) {
		error.value = toFailure(cause).message || "Could not save the report.";
	} finally {
		busy.value = false;
	}
}

async function apply(id: unknown) {
	if (!id || id === saved.value?.id) return;
	try {
		saved.value = await savedReport(String(id));
		const settings = saved.value.settings as CustomReportSettings;
		hidden.value = [...settings.hiddenColumns];
		emit("apply", settings.filters);
	} catch (cause) {
		showToast(toFailure(cause).message || "Could not open the saved report.", { tone: "danger" });
	}
}

watch(() => route.query.report, apply);
onMounted(() => apply(route.query.report));
</script>

<template>
	<MStatusChip v-if="saved" tone="info" :label="saved.name" />
	<MButton :disabled="!columns.length" @click="picking = true">
		Columns{{ hidden.length ? ` (${columns.length - hidden.length}/${columns.length})` : "" }}
	</MButton>
	<MButton @click="startNaming">Save as</MButton>

	<MDialog v-model:open="picking" title="Columns" description="Untick a column to hide it.">
		<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
			<MCheckbox
				v-for="column in columns"
				:key="column.key"
				:label="column.label"
				:model-value="!hidden.includes(column.key)"
				:disabled="!hidden.includes(column.key) && hidden.length >= columns.length - 1"
				@update:model-value="(on: boolean) => show(column.key, on)"
			/>
		</div>
		<template #actions>
			<MButton v-if="hidden.length" variant="tertiary" @click="hidden = []">Show all</MButton>
			<MButton variant="primary" @click="picking = false">Done</MButton>
		</template>
	</MDialog>

	<MDialog
		v-model:open="naming"
		title="Save as"
		description="Saves these filters and columns as your own version of this report."
	>
		<form @submit.prevent="save">
			<MField required v-slot="f" label="Report Name" :error="error ?? undefined">
				<MInput v-model="name" :id="f.id" />
			</MField>
		</form>
		<template #actions>
			<MButton @click="naming = false">Cancel</MButton>
			<MButton variant="primary" :loading="busy" :disabled="!name.trim()" @click="save">Save</MButton>
		</template>
	</MDialog>
</template>
