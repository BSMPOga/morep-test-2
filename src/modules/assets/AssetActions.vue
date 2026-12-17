<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ApiError } from "../../api/client";
import MButton from "../../components/morep/MButton.vue";
import { can } from "../access/access";
import { documentAction, type DocumentRow } from "../documents/documents.api";
import { assetSellable } from "./sellable";

// An asset's own actions: post the depreciation due today, sell or scrap it (on its own screen), or restore a
// scrapped one.
const props = defineProps<{ doc: DocumentRow; dirty: boolean }>();
const emit = defineEmits<{ changed: [doc: DocumentRow]; error: [message: string] }>();
const busy = ref(false);

const payload = computed(() => props.doc.payload ?? {});
const status = computed(() => String(payload.value.status ?? ""));
const live = computed(
	() => props.doc.docstatus === 1 && !["Sold", "Scrapped"].includes(status.value) && can("assets", "submit"),
);
const show = computed(() => ({
	depreciate:
		live.value && Boolean(payload.value.calculateDepreciation) && status.value !== "Fully Depreciated",
	dispose: live.value,
	restore: status.value === "Scrapped" && can("assets", "submit"),
}));
// The way out is named for what the item allows: an item that cannot be sold can only be scrapped.
const sellable = ref(false);
watch(
	() => payload.value.itemId,
	async (itemId) => {
		sellable.value = live.value ? await assetSellable(itemId).catch(() => false) : false;
	},
	{ immediate: true },
);
const disposePath = computed(() => `/app/assets/${encodeURIComponent(props.doc.name)}/dispose`);

async function act(action: string) {
	busy.value = true;
	try {
		emit("changed", await documentAction(props.doc.doctype, props.doc.name, action));
	} catch (cause) {
		emit("error", cause instanceof ApiError ? cause.message : "Something went wrong. Try again.");
	} finally {
		busy.value = false;
	}
}
</script>

<template>
	<MButton v-if="show.depreciate" :loading="busy" @click="act('depreciate')">Post depreciation</MButton>
	<MButton v-if="show.dispose" variant="destructive" :disabled="busy" :to="disposePath">{{
		sellable ? "Sell or scrap" : "Scrap"
	}}</MButton>
	<MButton v-if="show.restore" variant="primary" :loading="busy" @click="act('restore')"
		>Restore asset</MButton
	>
</template>
