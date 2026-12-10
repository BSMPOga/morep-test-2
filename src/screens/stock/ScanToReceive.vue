<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MField, MInput, MScanPanel } from "../../components/morep";
import { toFailure, type Failure } from "../../layouts/states";
import { getDocument } from "../../modules/documents/documents.api";

// PHONE.1.1 Scan to receive: point the camera at the PO barcode or packing slip QR, or type the PO number.
// The camera panel is MScanPanel; the typed path (toggle + PO number form) is its `typed` slot.
const router = useRouter();
const typing = ref(false);
const number = ref("");
const failure = ref<Failure | null>(null);
const pending = ref(false);

async function open() {
	await openCode(number.value);
}
async function openCode(code: string) {
	const name = code.trim();
	if (!name) return;
	pending.value = true;
	failure.value = null;
	try {
		await getDocument("Purchase Order", name);
		await router.push(`/app/stock/receive/${encodeURIComponent(name)}`);
	} catch (cause) {
		const result = toFailure(cause);
		failure.value =
			result.state === "empty"
				? { state: "validation", message: `There is no purchase order ${name}.`, fieldErrors: [] }
				: result;
	} finally {
		pending.value = false;
	}
}
</script>

<template>
	<JobPage
		title="Scan the packing slip or PO"
		:state="failure?.state"
		:failure="failure"
		subtitle="Point at the barcode, or type the order number."
	>
		<MScanPanel prompt="Point at the PO barcode or packing slip QR" @scan="openCode">
			<template #typed>
				<div class="flex justify-center">
					<MButton v-if="!typing" variant="tertiary" @click="typing = true">Type the PO number</MButton>
				</div>
				<form v-if="typing" class="flex flex-col gap-4" @submit.prevent="open">
					<MField label="PO number" :error="failure?.state === 'validation' ? failure.message : undefined">
						<template #default="f">
							<MInput
								v-model="number"
								kind="scan"
								:id="f.id"
								:described-by="f.describedBy"
								:invalid="f.invalid"
								placeholder="PUR-ORD-2026-00001"
							/>
						</template>
					</MField>
					<MButton variant="primary" type="submit" size="touch" block :loading="pending">Open order</MButton>
				</form>
			</template>
		</MScanPanel>
	</JobPage>
</template>
