<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { useAction } from "../../layouts/states";
import { MButton, MCard, MField, MSelect } from "../../components/morep";
import { createDocument, makeFrom, pageDocuments } from "../../modules/documents/documents.api";

// Every "New" opens the full form (all of classic's fields, in this UI). meta:
//   doctype, detailPath, formSuffix (e.g. "/edit" where the record's own page is a summary);
//   sources: { queryKey: source doctype } — ?request=MR-1 makes the draft from that record; ?id=X opens draft X;
//   pickFrom: a source doctype the user picks first (a return is made from the invoice or receipt it returns).
type Meta = {
	doctype: string;
	detailPath: string;
	documentLabel?: string;
	formSuffix?: string;
	sources?: Record<string, string>;
	pickFrom?: { doctype: string; label: string; query: string };
};
const route = useRoute();
const router = useRouter();
const meta = route.meta as unknown as Meta;
const label = String(meta.documentLabel ?? meta.doctype).toLowerCase();
const open = (name: string) =>
	router.replace(`${meta.detailPath}/${encodeURIComponent(name)}${meta.formSuffix ?? ""}`);

const make = useAction(async (from?: { doctype: string; name: string }) => {
	const doc = from
		? await makeFrom(meta.doctype, from.doctype, from.name)
		: await createDocument(meta.doctype);
	await open(doc.name);
});

const picking = ref(false);
const sourceName = ref("");
const sourceOptions = ref<{ value: string; label: string }[]>([]);
const pickFrom = computed(() => meta.pickFrom);

onMounted(async () => {
	const q = route.query;
	if (q.id) return void open(String(q.id));
	for (const [key, doctype] of Object.entries({
		...(meta.sources ?? {}),
		...(meta.pickFrom ? { [meta.pickFrom.query]: meta.pickFrom.doctype } : {}),
	}))
		if (q[key]) return void make.run({ doctype, name: String(q[key]) });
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
		:title="`New ${label}`"
		:state="make.failure.value?.state ?? (picking ? 'default' : 'loading')"
		:failure="make.failure.value"
		@retry="make.run()"
	>
		<template v-if="picking && pickFrom" #actions>
			<MButton
				variant="primary"
				:disabled="!sourceName"
				:loading="make.pending.value"
				@click="make.run({ doctype: pickFrom.doctype, name: sourceName })"
				>Continue</MButton
			>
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
