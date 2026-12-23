<script setup lang="ts">
import { Alert, Button } from "frappe-ui";
import { computed, onMounted, ref, watch } from "vue";
import { showFieldsToFix } from "../../layouts/states";
import { sameRecord } from "../../shared/format";
import { useRoute, useRouter } from "vue-router";
import AppAuditLog from "../../components/ui/AppAuditLog.vue";
import FormSection from "../../desk/FormSection.vue";
import FormView from "../../desk/FormView.vue";
import { ApiError } from "../../api/client";
import { can } from "../../modules/access/access";
import {
	blank,
	masterFor,
	missingRequired,
	toBody,
	withLink,
	type Field,
} from "../../modules/masters/definitions";
import { errorLines } from "../../shared";
import type { CustomizationMeta } from "../../shared/customization";
import { getMeta, isHidden, toFields, withProperties } from "../../modules/customization/customization";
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
// API names it, and the page moves to its id. Editing the name fields renames the row; links follow by id. Customize
// Form changes standard fields' labels, mandatory, defaults and visibility; custom fields go after their insert-after
// field (else in a Custom Fields section) and save as the body's `custom`.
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
// A link whose doctype another field names (User Permission's For Value) clears when that field changes.
watch(
	() => [
		values.value,
		...definition.value.fields.filter((f) => f.linkBy).map((f) => values.value[f.linkBy!]),
	],
	(now, before) => {
		// A record loaded in place of another keeps its own values.
		if (!before || now[0] !== before[0]) return;
		definition.value.fields
			.filter((f) => f.linkBy)
			.forEach((f, i) => {
				if (before[i + 1] !== undefined && now[i + 1] !== before[i + 1]) values.value[f.key] = null;
			});
	},
);
const error = ref<string | null>(null);
// Field problems, each named as the form names it ("Maintenance Tasks, row 1 · Start Date: ...").
const errorDetails = ref<string[]>([]);
watch(errorDetails, (lines) => {
	if (lines.length) void showFieldsToFix();
});
const message = ref<string | null>(null);
const busy = ref(false);
const refresh = ref(0);

const meta = ref<CustomizationMeta | null>(null);
const properties = computed(() => meta.value?.properties ?? []);
const standard = computed(() =>
	definition.value.fields.map((field) => withProperties(field, properties.value)),
);
const customFields = computed(() => toFields(meta.value?.fields ?? []));
// A custom field is drawn in place of a standard one with its key under `custom`.
type Placed = Field & { custom?: boolean };
const fields = computed(() => {
	const out: Placed[] = standard.value.filter(
		(field) =>
			!(field.newOnly && !isNew.value) &&
			!isHidden(field, properties.value) &&
			(!field.showWhen || values.value[field.showWhen.key] === field.showWhen.value),
	);
	for (const field of customFields.value) {
		const after = meta.value?.fields.find((def) => def.fieldname === field.key)?.insertAfter;
		const at = out.findIndex((row) => !row.custom && row.key === after);
		if (at < 0) {
			out.push({ ...field, custom: true, section: "Custom Fields" });
			continue;
		}
		// After its field and the custom fields already placed there.
		let next = at + 1;
		while (out[next]?.custom) next += 1;
		out.splice(next, 0, { ...field, custom: true, section: out[at].section });
	}
	return out;
});
const customValues = () => (values.value.custom ??= {}) as Record<string, unknown>;
const body = (row: Record<string, unknown>) => ({
	...toBody(standard.value, row, isNew.value),
	custom: toBody(customFields.value, (row.custom ?? {}) as Record<string, unknown>, true),
});
const sections = computed(() => {
	const out: { title?: string; fields: Placed[] }[] = [];
	for (const field of fields.value) {
		const last = out[out.length - 1];
		if (last && last.title === field.section) last.fields.push(field);
		else out.push({ title: field.section, fields: [field] });
	}
	return out;
});

const dirty = computed(
	() => isNew.value || (saved.value !== null && !sameRecord(body(values.value), body(toValues(saved.value)))),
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
	const out: Record<string, unknown> = { ...blank(standard.value), ...row };
	const nameField = definition.value.nameField;
	if (nameField && !row[nameField]) out[nameField] = row.name;
	for (const field of definition.value.fields) {
		if (out[field.key] === null) out[field.key] = field.type === "table" ? [] : "";
	}
	const custom = { ...blank(customFields.value), ...((row.custom ?? {}) as Record<string, unknown>) };
	for (const field of customFields.value) if (custom[field.key] === null) custom[field.key] = "";
	out.custom = custom;
	return out;
}

async function load() {
	error.value = null;
	message.value = null;
	try {
		meta.value = await getMeta(definition.value.doctype);
	} catch {
		meta.value = null;
	}
	if (isNew.value) {
		saved.value = null;
		// Keeps what was typed while the customizations loaded; fills the rest from the defaults.
		const typed = values.value;
		values.value = {
			...blank(standard.value),
			...typed,
			custom: { ...blank(customFields.value), ...(typed.custom as object) },
		};
		return;
	}
	try {
		saved.value = await getMaster(definition.value.doctype, id.value);
		values.value = toValues(saved.value);
	} catch (cause) {
		error.value = cause instanceof ApiError ? cause.message : "Could not load.";
	}
}

const labels = computed(() => {
	const fields = [...standard.value, ...customFields.value];
	return {
		table: (key: string) => fields.find((field) => field.key === key)?.label,
		field: (key: string, table?: string) =>
			(table ? fields.find((field) => field.key === table)?.columns : fields)?.find(
				(field) => field.key === key,
			)?.label,
	};
});

async function save() {
	busy.value = true;
	error.value = null;
	message.value = null;
	errorDetails.value = [];
	const missing = [
		...missingRequired(standard.value, values.value),
		...missingRequired(customFields.value, customValues()),
	];
	if (missing.length) {
		error.value = "Fix these and try again:";
		errorDetails.value = errorLines(missing, labels.value);
		busy.value = false;
		return;
	}
	try {
		// Some masters go on to where they are used once saved (a maintenance plan to Maintenance).
		const afterSave = route.meta.afterSave ? String(route.meta.afterSave) : null;
		if (isNew.value) {
			const created = await createMaster(definition.value.doctype, body(values.value));
			if (afterSave) {
				await router.push(afterSave);
				return;
			}
			await router.push({
				path: `${listPath.value}/${encodeURIComponent(created.id)}`,
				state: { saved: true },
			});
			return;
		}
		saved.value = await updateMaster(definition.value.doctype, id.value, body(values.value));
		if (afterSave) {
			await router.push(afterSave);
			return;
		}
		values.value = toValues(saved.value);
		message.value = "Saved.";
		refresh.value += 1;
	} catch (cause) {
		if (cause instanceof ApiError && cause.fieldErrors.length) {
			error.value = "Fix these and try again:";
			errorDetails.value = errorLines(cause.fieldErrors, labels.value);
		} else error.value = cause instanceof ApiError ? cause.message : "Could not save. Try again.";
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
onMounted(show);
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
			<MBanner v-if="error" type="blocked" :message="error">
				<template v-if="errorDetails.length" #details>
					<ul class="list-disc pl-5 text-body text-ink">
						<li v-for="line in errorDetails" :key="line">{{ line }}</li>
					</ul>
				</template>
			</MBanner>
			<MBanner v-else-if="message" type="success" :message="message" />
		</template>
		<template v-if="isNew || saved">
			<MCard v-for="(section, index) in sections" :key="index" :title="section.title">
				<div
					:class="
						definition.doctype === 'Currency Exchange'
							? 'grid gap-4 md:grid-cols-2 lg:grid-cols-[10rem_12rem_12rem_12rem]'
							: 'grid gap-4 md:grid-cols-2'
					"
				>
					<template v-for="field in section.fields" :key="field.key">
						<AppMasterField
							v-if="field.custom"
							v-model="customValues()[field.key]"
							:field="withLink(field, customValues())"
							:disabled="!canSave"
						/>
						<AppMasterField
							v-else
							v-model="values[field.key]"
							:field="withLink(field, values)"
							:disabled="!canSave || (field.createOnly && !isNew)"
							:class="field.type === 'table' ? 'md:col-span-2' : ''"
						/>
					</template>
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
						v-else-if="field.custom"
						v-model="customValues()[field.key]"
						:field="withLink(field, customValues())"
						:disabled="!canSave"
					/>
					<MasterField
						v-else
						v-model="values[field.key]"
						:field="withLink(field, values)"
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
