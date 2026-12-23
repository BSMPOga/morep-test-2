<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { useAction } from "../../layouts/states";
import { MBanner, MButton, MCard, MField, MSelect, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import AppLinkField from "../../components/ui/AppLinkField.vue";
import type { LinkDoctype } from "../../modules/masters/definitions";
import type { MasterOption } from "../../modules/masters/masters.api";
import { createDocument, getDocument, makeFrom, pageDocuments } from "../../modules/documents/documents.api";
import { formatNumber } from "../../shared/format";
import { namesOf } from "../../screens/stock/stock.api";

// Every "New" opens the full form (all of classic's fields, in this UI). meta:
//   doctype, detailPath, formSuffix (e.g. "/edit" where the record's own page is a summary);
//   sources: { queryKey: source doctype } — ?request=MR-1 makes the draft from that record; ?id=X opens draft X;
//   pickFrom: a source doctype the user picks first (a return is made from the invoice or receipt it returns);
//   needs: a link the API needs to make the draft from a source (an order from a request needs its supplier). The
//     page shows the source's lines and asks for it, then makes the draft, as the classic desk does.
type Meta = {
	doctype: string;
	detailPath: string;
	documentLabel?: string;
	formSuffix?: string;
	sources?: Record<string, string>;
	pickFrom?: { doctype: string; label: string; query: string };
	needs?: { source: string; key: string; doctype: LinkDoctype; label: string };
};
type From = { doctype: string; name: string };
const route = useRoute();
const router = useRouter();
const meta = route.meta as unknown as Meta;
const label = String(meta.documentLabel ?? meta.doctype).toLowerCase();
const open = (name: string) =>
	router.replace(`${meta.detailPath}/${encodeURIComponent(name)}${meta.formSuffix ?? ""}`);

const make = useAction(async (from?: From, body: Record<string, unknown> = {}) => {
	const doc = from
		? await makeFrom(meta.doctype, from.doctype, from.name, body)
		: await createDocument(meta.doctype);
	await open(doc.name);
});

const picking = ref(false);
const sourceName = ref("");
const sourceOptions = ref<{ value: string; label: string }[]>([]);
const pickFrom = computed(() => meta.pickFrom);

// The link the API needs first (meta.needs), and the source's lines shown beside it.
type Line = { id: string; item: string; qty: string };
const asking = ref<From | null>(null);
const needed = ref("");
const lines = ref<Line[]>([]);
const enabled = (option: MasterOption) => !option.disabled;
const lineColumns: TableColumn<Line>[] = [
	{ key: "item", label: "Item" },
	{ key: "qty", label: "Qty", kind: "number", width: "w-32" },
];
async function ask(from: From) {
	asking.value = from;
	try {
		const rows = ((await getDocument(from.doctype, from.name)).payload?.items ?? []) as Record<
			string,
			unknown
		>[];
		const names = await namesOf(
			"Item",
			rows.map((row) => String(row.itemId ?? "")),
		);
		lines.value = rows.map((row, index) => ({
			id: String(row.id ?? index),
			item: names.get(String(row.itemId)) ?? String(row.itemId ?? ""),
			qty: formatNumber(String(row.qty ?? 0), 0),
		}));
	} catch {
		// The lines are context only; the API still makes the draft.
	}
}

onMounted(async () => {
	const q = route.query;
	if (q.id) return void open(String(q.id));
	for (const [key, doctype] of Object.entries({
		...(meta.sources ?? {}),
		...(meta.pickFrom ? { [meta.pickFrom.query]: meta.pickFrom.doctype } : {}),
	}))
		if (q[key]) {
			const from = { doctype, name: String(q[key]) };
			if (meta.needs?.source === key) return void ask(from);
			return void make.run(from);
		}
	if (!meta.pickFrom) return void make.run();
	picking.value = true;
	const page = await pageDocuments(meta.pickFrom.doctype, { docstatus: 1, limit: 100 }).catch(() => ({
		rows: [],
	}));
	sourceOptions.value = page.rows.map((row) => ({
		value: row.name,
		label: row.supplier ? `${row.name} · ${row.supplier}` : row.name,
	}));
});
</script>

<template>
	<JobPage
		:title="asking ? `New ${label} from ${asking.name}` : `New ${label}`"
		:state="asking ? 'default' : (make.failure.value?.state ?? (picking ? 'default' : 'loading'))"
		:failure="asking ? null : make.failure.value"
		@retry="make.run()"
	>
		<template v-if="asking && meta.needs" #actions>
			<MButton
				variant="primary"
				:disabled="!needed"
				:loading="make.pending.value"
				@click="make.run(asking, { [meta.needs.key]: needed })"
				>Continue</MButton
			>
		</template>
		<template v-else-if="picking && pickFrom" #actions>
			<MButton
				variant="primary"
				:disabled="!sourceName"
				:loading="make.pending.value"
				@click="make.run({ doctype: pickFrom.doctype, name: sourceName })"
				>Continue</MButton
			>
		</template>
		<template v-if="asking && meta.needs">
			<MBanner v-if="make.failure.value" type="blocked" :message="make.failure.value.message" />
			<MCard :title="meta.needs.label">
				<div class="max-w-xl">
					<MField v-slot="f" :label="meta.needs.label" required>
						<AppLinkField
							:id="f.id"
							v-model="needed"
							:doctype="meta.needs.doctype"
							:pick="enabled"
							:placeholder="`Choose a ${meta.needs.label.toLowerCase()}`"
						/>
					</MField>
				</div>
			</MCard>
			<MCard :title="`Items on ${asking.name}`">
				<MTable :caption="`Items on ${asking.name}`" :columns="lineColumns" :rows="lines" />
			</MCard>
		</template>
		<MCard v-if="picking && pickFrom" :title="pickFrom.label">
			<div class="max-w-xl">
				<MField v-slot="f" :label="pickFrom.label" required>
					<MSelect
						v-model="sourceName"
						:id="f.id"
						:options="sourceOptions"
						:placeholder="sourceOptions.length ? 'Choose one' : 'None submitted yet'"
					/>
				</MField>
			</div>
		</MCard>
	</JobPage>
</template>
