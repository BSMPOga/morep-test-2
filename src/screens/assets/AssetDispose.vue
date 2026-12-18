<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import NextStepBar from "../../layouts/NextStepBar.vue";
import {
	MButton,
	MCard,
	MDateInput,
	MField,
	MInput,
	MKeyValue,
	MLinkField,
	MSelect,
	MStatusChip,
} from "../../components/morep";
import { formatDate, formatMoney, statusLine } from "../../shared/format";
import { can } from "../../modules/access/access";
import {
	createDocument,
	getDocument,
	saveDraft,
	submitDocument,
} from "../../modules/documents/documents.api";
import { company, me } from "../../shell/me";
import { useAction, useLoad } from "../../layouts/states";
import { assetSellable, depreciateAsset, scrapAsset } from "./assets.api";
import { assetStatusView, DISPOSED, isoToday } from "./assets";

// FA.2.2 Sell or scrap an asset. Selling makes a sales invoice with the asset on its row; scrapping posts the
// scrap voucher. Both post depreciation up to the date first, and the API refuses a date before the last posted
// depreciation: the screen says so as a rule block (PT-03) and offers to post depreciation, then retry.
const route = useRoute();
const name = computed(() => String(route.params.id));
const currency = computed(() => company.value?.currency ?? "CAD");

const asset = useLoad(() => getDocument("Asset", name.value));
onMounted(() => void asset.reload());
const payload = computed(() => asset.data.value?.payload ?? {});
const assetName = computed(() => String(payload.value.assetName ?? name.value));
const status = computed(() => String(payload.value.status ?? ""));
const gone = computed(() => DISPOSED.has(status.value));

// Selling is offered only when the asset's item can be sold; otherwise scrap is the one way out.
const sellable = ref(false);
const mode = ref<"sell" | "scrap">("scrap");
watch(
	() => payload.value.itemId,
	async (itemId) => {
		sellable.value = await assetSellable(itemId).catch(() => false);
		mode.value = sellable.value ? "sell" : "scrap";
	},
);
const modes = computed(() => [
	...(sellable.value ? [{ value: "sell", label: "Sell it" }] : []),
	{ value: "scrap", label: "Scrap it" },
]);
const date = ref(isoToday());
const customerId = ref("");
const price = ref("");
let invoice = ""; // a draft sale kept when the submit was refused, so a retry saves over it

const done = ref<{ message: string } | null>(null);
const submit = useAction(async () => {
	if (mode.value === "scrap") {
		await scrapAsset(name.value, date.value);
		done.value = { message: `${assetName.value} scrapped on ${formatDate(date.value)}.` };
		return;
	}
	if (!invoice) invoice = (await createDocument("Sales Invoice")).name;
	await saveDraft("Sales Invoice", invoice, {
		customerId: customerId.value,
		postingDate: date.value,
		items: [
			{
				itemId: payload.value.itemId,
				qty: "1",
				rate: price.value,
				assetId: asset.data.value?.id,
			},
		],
	});
	await submitDocument("Sales Invoice", invoice);
	done.value = { message: `${assetName.value} sold on sales invoice ${invoice}.` };
});
const fix = useAction(async () => {
	await depreciateAsset(name.value);
	submit.failure.value = null;
});

const blocked = computed(() => submit.failure.value?.state === "blocked");
const state = computed(() => {
	if (submit.failure.value && submit.failure.value.state !== "validation") return submit.failure.value.state;
	if (submit.failure.value) return "validation" as const;
	if (fix.failure.value) return fix.failure.value.state;
	return asset.state.value === "default" ? ("default" as const) : asset.state.value;
});
const failure = computed(() => submit.failure.value ?? fix.failure.value ?? asset.failure.value);
const verb = computed(() => (mode.value === "sell" ? "Sell" : "Scrap"));
const title = computed(() => `${verb.value} ${assetName.value}`);
const line = computed(() =>
	done.value ? statusLine("Done", me.value?.name) : statusLine("Not sent yet", me.value?.name),
);
const items = computed(() => [
	{ label: "Asset", value: assetName.value },
	{ label: "Status", value: assetStatusView(status.value).label },
	{
		label: `Book value at ${formatDate(isoToday())}`,
		value: formatMoney(String(payload.value.valueAfterDepreciation ?? "0"), currency.value),
	},
]);
</script>

<template>
	<JobPage :title="title" :status-line="line" :state="state" :failure="failure" @retry="asset.reload()">
		<template #status>
			<MStatusChip v-if="done" tone="success" label="Done" />
			<MStatusChip v-else-if="blocked" tone="danger" label="Blocked" />
			<MStatusChip v-else tone="neutral" label="Not sent yet" />
		</template>
		<template #actions>
			<MButton v-if="done" variant="primary" to="/app/assets">Back to assets</MButton>
			<MButton
				v-else
				variant="primary"
				:disabled="
					blocked ||
					submit.pending.value ||
					gone ||
					!can('assets', 'submit') ||
					(mode === 'sell' && !can('selling', 'create'))
				"
				@click="submit.run()"
				>{{ verb }}</MButton
			>
		</template>
		<template #blocked-actions>
			<MButton :disabled="fix.pending.value" @click="fix.run()">Post depreciation first</MButton>
		</template>
		<NextStepBar v-if="done" :message="done.message" />
		<MCard v-if="!done" :title="mode === 'sell' ? 'Sale' : 'Scrap'">
			<MKeyValue :items="items" />
			<div class="grid max-w-xl gap-4">
				<p v-if="!sellable" class="text-body text-muted">
					This asset's item is not set up for selling, so it can only be scrapped.
				</p>
				<MField v-else v-slot="f" label="What are you doing?">
					<MSelect
						v-model="mode"
						:id="f.id"
						:options="modes"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<MField required v-slot="f" label="Date" :error="submit.fieldError('date')">
					<MDateInput
						v-model="date"
						:id="f.id"
						:max="isoToday()"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
				<template v-if="mode === 'sell'">
					<MField v-slot="f" label="Buyer" required :error="submit.fieldError('customerId')">
						<MLinkField
							v-model="customerId"
							doctype="Customer"
							:pick="(o) => !o.disabled && o.enabled !== false"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
					<MField v-slot="f" label="Price" required :error="submit.fieldError('rate')">
						<MInput
							v-model="price"
							kind="amount"
							:currency="currency"
							:id="f.id"
							:described-by="f.describedBy"
							:invalid="f.invalid"
						/>
					</MField>
				</template>
			</div>
		</MCard>
	</JobPage>
</template>
