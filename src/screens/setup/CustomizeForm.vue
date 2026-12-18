<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import {
	MBanner,
	MButton,
	MCard,
	MCheckbox,
	MEmptyState,
	MField,
	MInput,
	MSelect,
} from "../../components/morep";
import { showToast } from "../../components/morep/toast";
import { toFailure, type Failure } from "../../layouts/states";
import { can } from "../../modules/access/access";
import { getMeta, saveForm } from "../../modules/customization/customization";
import { MASTERS } from "../../modules/masters/definitions";
import type { CustomizationMeta } from "../../shared/customization";

// Customize Form (classic /desk/customize-form), for master forms: each standard field's label, mandatory, hidden
// and default. Saving replaces the doctype's property setters. Custom fields are added under Custom fields.
interface Row {
	fieldname: string;
	standard: string;
	label: string;
	reqd: boolean;
	hidden: boolean;
	default: string;
}

const route = useRoute();
const router = useRouter();
const options = MASTERS.filter((master) => master.resource !== "core")
	.map((master) => ({ value: master.doctype, label: master.doctype }))
	.sort((a, b) => a.label.localeCompare(b.label));
const doctype = computed(() => String(route.query.doctype ?? ""));
const meta = ref<CustomizationMeta | null>(null);
const rows = ref<Row[]>([]);
const loading = ref(false);
const busy = ref(false);
const failure = ref<Failure | null>(null);
const canSave = computed(() => can("core", "write"));
const customFieldsPath = "/app/settings/records/custom-field";

function toRows(next: CustomizationMeta) {
	const fields = MASTERS.find((master) => master.doctype === doctype.value)?.fields ?? [];
	const value = (fieldname: string, property: string) =>
		next.properties.find((row) => row.fieldname === fieldname && row.property === property)?.value;
	rows.value = fields
		.filter((field) => field.type !== "table")
		.map((field) => ({
			fieldname: field.key,
			standard: field.label,
			label: value(field.key, "label") ?? "",
			reqd: value(field.key, "reqd") === "1",
			hidden: value(field.key, "hidden") === "1",
			default: value(field.key, "default") ?? "",
		}));
}

async function load() {
	failure.value = null;
	meta.value = null;
	rows.value = [];
	if (!doctype.value) return;
	loading.value = true;
	try {
		meta.value = await getMeta(doctype.value);
		toRows(meta.value);
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}

async function save() {
	busy.value = true;
	failure.value = null;
	try {
		meta.value = await saveForm(doctype.value, {
			fields: rows.value.map((row) => ({
				fieldname: row.fieldname,
				label: row.label || null,
				reqd: row.reqd,
				hidden: row.hidden,
				default: row.default || null,
			})),
		});
		toRows(meta.value);
		showToast(`${doctype.value} form saved.`);
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		busy.value = false;
	}
}

const choose = (value: string) => router.replace({ query: { doctype: value || undefined } });
watch(doctype, load);
onMounted(load);
</script>

<template>
	<JobPage
		title="Customize form"
		status-line="Change a setup form's field labels, mandatory fields, hidden fields and defaults"
		:state="loading ? 'loading' : 'default'"
	>
		<template #actions>
			<MButton :to="customFieldsPath">Custom fields</MButton>
			<MButton v-if="canSave && rows.length" variant="primary" :loading="busy" @click="save">Save</MButton>
		</template>
		<MBanner
			v-if="failure"
			:type="failure.state === 'validation' || failure.state === 'blocked' ? 'blocked' : 'warning'"
			:message="failure.message"
			:reference="failure.reference"
		/>

		<MCard title="Form">
			<MField required v-slot="f" label="Form" class="sm:max-w-sm">
				<MSelect
					:id="f.id"
					:model-value="doctype"
					:options="options"
					placeholder="Select option"
					required
					@update:model-value="choose"
				/>
			</MField>
		</MCard>

		<MEmptyState v-if="!doctype" title="Choose a form" reason="Its standard fields appear here to change." />

		<template v-else-if="meta">
			<MCard title="Fields">
				<div
					class="hidden gap-3 border-b border-line pb-2 text-sm text-muted md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_7rem_6rem_minmax(0,1fr)]"
				>
					<span>Field</span><span>Label</span><span /><span /><span>Default</span>
				</div>
				<div
					v-for="row in rows"
					:key="row.fieldname"
					class="grid grid-cols-2 items-center gap-3 border-b border-line pb-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_7rem_6rem_minmax(0,1fr)] md:pb-2"
				>
					<span class="col-span-2 truncate text-ink md:col-span-1">{{ row.standard }}</span>
					<MInput
						v-model="row.label"
						class="col-span-2 md:col-span-1"
						:placeholder="row.standard"
						:aria-label="`${row.standard} label`"
						:disabled="!canSave"
					/>
					<MCheckbox
						v-model="row.reqd"
						:aria-label="`${row.standard} mandatory`"
						:disabled="!canSave"
						label="Mandatory"
					/>
					<MCheckbox
						v-model="row.hidden"
						:aria-label="`${row.standard} hidden`"
						:disabled="!canSave"
						label="Hidden"
					/>
					<MInput
						v-model="row.default"
						class="col-span-2 md:col-span-1"
						placeholder="Default"
						:aria-label="`${row.standard} default`"
						:disabled="!canSave"
					/>
				</div>
			</MCard>

			<MCard title="Custom fields">
				<template #actions>
					<MButton v-if="canSave" icon="plus" :to="`${customFieldsPath}/new`">Add a custom field</MButton>
				</template>
				<p v-if="!meta.fields.length" class="text-sm text-muted">No custom fields yet.</p>
				<ul v-else class="flex flex-col gap-1 text-sm">
					<li v-for="field in meta.fields" :key="field.fieldname">
						{{ field.label }} <span class="text-muted">({{ field.fieldtype }}, {{ field.fieldname }})</span>
					</li>
				</ul>
			</MCard>
		</template>
	</JobPage>
</template>
