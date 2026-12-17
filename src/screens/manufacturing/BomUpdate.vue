<script setup lang="ts">
import { computed, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { MBanner, MButton, MCard, MField, MLinkField } from "../../components/morep";
import { apiRequest } from "../../api/client";
import { can } from "../../modules/access/access";
import { toFailure, type Failure } from "../../layouts/states";

// BOM update tool (the classic BOM Update Tool): put a new BOM in place of another in every BOM that uses it, or
// work out every BOM's cost again from today's rates.
const currentBomId = ref("");
const newBomId = ref("");
const busy = ref<"replace" | "costs" | null>(null);
const failure = ref<Failure | null>(null);
const notice = ref("");
const allowed = computed(() => can("manufacturing", "write"));
const live = (o: { docstatus?: number; disabled?: boolean }) => o.docstatus !== 2 && !o.disabled;

async function run(kind: "replace" | "costs", path: string, body: object, done: (n: number) => string) {
	busy.value = kind;
	failure.value = null;
	notice.value = "";
	try {
		const result = await apiRequest<{ updated: number }>(path, { auth: true, body });
		notice.value = done(result.updated);
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		busy.value = null;
	}
}
function replace() {
	if (!currentBomId.value || !newBomId.value) {
		failure.value = {
			state: "validation",
			message: "Choose the current BOM and the new BOM.",
			fieldErrors: [],
		};
		return;
	}
	if (currentBomId.value === newBomId.value) {
		failure.value = {
			state: "validation",
			message: "The new BOM must differ from the current one.",
			fieldErrors: [],
		};
		return;
	}
	void run(
		"replace",
		"/manufacturing/bom-update/replace",
		{ currentBomId: currentBomId.value, newBomId: newBomId.value },
		(n) => `Replaced in ${n} BOM${n === 1 ? "" : "s"}.`,
	);
}
const costs = () =>
	run(
		"costs",
		"/manufacturing/bom-update/costs",
		{},
		(n) => `Updated the cost of ${n} BOM${n === 1 ? "" : "s"}.`,
	);
</script>

<template>
	<JobPage
		title="BOM update tool"
		status-line="Swap a BOM everywhere it is used, or re-cost every BOM"
		:state="!allowed ? 'denied' : failure ? failure.state : 'default'"
		:failure="failure"
	>
		<template #banner>
			<MBanner v-if="notice" type="success" :message="notice" />
		</template>

		<MCard title="Replace a BOM">
			<p class="mb-4 text-body text-muted">
				Every BOM that uses the current BOM takes the new one, and its cost is worked out again.
			</p>
			<div class="grid gap-4 md:grid-cols-2">
				<MField v-slot="f" label="Current BOM" required>
					<MLinkField v-model="currentBomId" doctype="BOM" :id="f.id" :pick="live" />
				</MField>
				<MField v-slot="f" label="New BOM" required>
					<MLinkField v-model="newBomId" doctype="BOM" :id="f.id" :pick="live" />
				</MField>
			</div>
			<div class="mt-4 flex justify-end">
				<MButton variant="primary" :loading="busy === 'replace'" :disabled="!!busy" @click="replace"
					>Replace</MButton
				>
			</div>
		</MCard>

		<MCard title="Update costs">
			<p class="mb-4 text-body text-muted">
				Work out every BOM's cost again from today's rates, lowest level first.
			</p>
			<div class="flex justify-end">
				<MButton :loading="busy === 'costs'" :disabled="!!busy" @click="costs">Update all BOM costs</MButton>
			</div>
		</MCard>
	</JobPage>
</template>
