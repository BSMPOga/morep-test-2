<script setup lang="ts">
import { Alert, Button } from "frappe-ui";
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import AppAuditLog from "../../components/ui/AppAuditLog.vue";
import FormSection from "../../desk/FormSection.vue";
import FormView from "../../desk/FormView.vue";
import { ApiError } from "../../api/client";
import { can } from "../../modules/access/access";
import { blank, masterFor, toBody, type Field } from "../../modules/masters/definitions";
import {
	createMaster,
	deleteMaster,
	getMaster,
	updateMaster,
	type MasterRow,
} from "../../modules/masters/masters.api";
import ChildTable from "./ChildTable.vue";
import MasterField from "./MasterField.vue";
import AppMasterField from "./AppMasterField.vue";
import JobPage from "../../layouts/JobPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MBanner from "../../components/morep/MBanner.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";

// A setup master's form: fields in sections, Save, and Delete. A new row starts from the fields' defaults; the
// API names it, and the page moves to its id. Editing the name fields renames the row; links follow by id.
const route = useRoute();
const router = useRouter();
const appRoute = computed(() => route.path.startsWith("/app/"));
const definition = computed(() => masterFor(String(route.meta.doctype))!);
const listPath = computed(() => String(route.meta.listPath ?? definition.value.path));
const statusLine = computed(() =>
	definition.value.doctype === "Project" ? "Project details" : "Setup record",
);
const isNew = computed(() => route.params.id === undefined);
const id = computed(() => String(route.params.id ?? ""));

const saved = ref<MasterRow | null>(null);
// A new form starts filled in right away, so nothing typed before mount is reset by the load.
const values = ref<Record<string, unknown>>(isNew.value ? blank(definition.value.fields) : {});
const error = ref<string | null>(null);
const message = ref<string | null>(null);
const busy = ref(false);
const refresh = ref(0);

const fields = computed(() =>
	definition.value.fields.filter(
		(field) =>
			!(field.newOnly && !isNew.value) &&
			(!field.showWhen || values.value[field.showWhen.key] === field.showWhen.value),
	),
);
const sections = computed(() => {
	const out: { title?: string; fields: Field[] }[] = [];
	for (const field of fields.value) {
		const last = out[out.length - 1];
		if (last && last.title === field.section) last.fields.push(field);
		else out.push({ title: field.section, fields: [field] });
	}
	return out;
});

const snapshot = (row: Record<string, unknown>) =>
	JSON.stringify(toBody(definition.value.fields, row, isNew.value));
const dirty = computed(
	() => isNew.value || (saved.value !== null && snapshot(values.value) !== snapshot(saved.value)),
);
const status = computed(() => {
	if (dirty.value) return { label: "Not Saved", theme: "amber" as const };
	if (saved.value?.disabled === true || saved.value?.enabled === false)
		return { label: "Disabled", theme: "gray" as const };
	return { label: "Enabled", theme: "green" as const };
});
const title = computed(() => {
	if (isNew.value) return `New ${definition.value.doctype}`;
	const field = definition.value.titleField;
	return saved.value ? String((field && saved.value[field]) ?? saved.value.name) : "";
});
const canSave = computed(() => can(definition.value.resource, isNew.value ? "create" : "write"));
const canDelete = computed(() => !isNew.value && can(definition.value.resource, "delete"));

// A saved row as form values: the name field shows the saved name where no column keeps it (an Item's code).
function toValues(row: MasterRow): Record<string, unknown> {
	const out: Record<string, unknown> = { ...blank(definition.value.fields), ...row };
	const nameField = definition.value.nameField;
	if (nameField && !row[nameField]) out[nameField] = row.name;
	for (const field of definition.value.fields) {
		if (out[field.key] === null) out[field.key] = field.type === "table" ? [] : "";
	}
	return out;
}

async function load() {
	error.value = null;
	message.value = null;
	if (isNew.value) {
		saved.value = null;
		values.value = blank(definition.value.fields);
		return;
	}
	try {
		saved.value = await getMaster(definition.value.doctype, id.value);
		values.value = toValues(saved.value);
	} catch (cause) {
		error.value = cause instanceof ApiError ? cause.message : "Could not load.";
	}
}

async function save() {
	busy.value = true;
	error.value = null;
	message.value = null;
	try {
		const body = toBody(definition.value.fields, values.value, isNew.value);
		if (isNew.value) {
			const created = await createMaster(definition.value.doctype, body);
			await router.push({
				path: `${listPath.value}/${encodeURIComponent(created.id)}`,
				state: { saved: true },
			});
			return;
		}
		saved.value = await updateMaster(definition.value.doctype, id.value, body);
		values.value = toValues(saved.value);
		message.value = "Saved.";
		refresh.value += 1;
	} catch (cause) {
		error.value = cause instanceof ApiError ? cause.message : "Could not save. Try again.";
	} finally {
		busy.value = false;
	}
}

async function remove() {
	if (!window.confirm(`Permanently delete ${definition.value.doctype} ${title.value}?`)) return;
	busy.value = true;
	error.value = null;
	try {
		await deleteMaster(definition.value.doctype, id.value);
		await router.push(listPath.value);
	} catch (cause) {
		error.value = cause instanceof ApiError ? cause.message : "Could not delete.";
	} finally {
		busy.value = false;
	}
}

// After a create, the page moves to the new row and says it was saved.
async function show() {
	await load();
	if (window.history.state?.saved) message.value = "Saved.";
}

watch(() => route.fullPath, show);
onMounted(() => (isNew.value ? undefined : show()));
</script>

<template>
	<JobPage
		v-if="appRoute"
		:title="title || `New ${definition.doctype}`"
		:status-line="statusLine"
		@retry="load"
	>
		<template #status>
			<MStatusChip
				:tone="dirty ? 'waiting' : saved?.disabled === true ? 'neutral' : 'success'"
				:label="dirty ? 'Not saved' : saved ? 'Enabled' : 'New'"
			/>
		</template>
		<template #actions>
			<MButton variant="secondary" :to="listPath">Back</MButton>
			<component :is="definition.actions" v-if="definition.actions && !isNew" :id="id" />
			<MButton v-if="canDelete" variant="destructive" :disabled="busy" @click="remove">Delete</MButton>
			<MButton v-if="canSave && dirty" variant="primary" :loading="busy" @click="save">Save</MButton>
		</template>
		<template #banner>
			<MBanner v-if="error" type="blocked" :message="error" />
			<MBanner v-else-if="message" type="success" :message="message" />
		</template>
		<template v-if="isNew || saved">
			<MCard v-for="(section, index) in sections" :key="index" :title="section.title">
				<div class="grid gap-4 md:grid-cols-2">
					<AppMasterField
						v-for="field in section.fields"
						:key="field.key"
						v-model="values[field.key]"
						:field="field"
						:disabled="!canSave || (field.createOnly && !isNew)"
						:class="field.type === 'table' ? 'md:col-span-2' : ''"
					/>
				</div>
			</MCard>
		</template>
		<MCard v-if="!isNew && saved" title="History">
			<AppAuditLog :key="refresh" :doctype="definition.doctype" :doc-name="id" />
		</MCard>
	</JobPage>
	<FormView v-else :list-label="definition.label" :list-to="listPath" :title="title" :status="status">
		<template #actions>
			<component :is="definition.actions" v-if="definition.actions && !isNew" :id="id" />
			<Button v-if="canDelete" variant="subtle" theme="red" :disabled="busy" @click="remove">Delete</Button>
			<Button v-if="canSave && dirty" variant="solid" :loading="busy" @click="save">Save</Button>
		</template>

		<div v-if="error || message" class="mx-auto w-full max-w-4xl px-5 pt-4">
			<Alert v-if="error" theme="red" :description="error" />
			<Alert v-if="message" theme="green" :description="message" />
		</div>

		<template v-if="isNew || saved">
			<FormSection v-for="(section, index) in sections" :key="index" :title="section.title">
				<template v-for="field in section.fields" :key="field.key">
					<div v-if="field.type === 'table'" class="col-span-full">
						<ChildTable
							v-model="values[field.key] as Record<string, unknown>[]"
							:field="field"
							:disabled="!canSave"
						/>
					</div>
					<MasterField
						v-else
						v-model="values[field.key]"
						:field="field"
						:disabled="!canSave || (field.createOnly && !isNew)"
					/>
				</template>
			</FormSection>
			<FormSection v-if="!isNew" wide>
				<AppAuditLog :key="refresh" :doctype="definition.doctype" :doc-name="id" />
			</FormSection>
		</template>
	</FormView>
</template>
