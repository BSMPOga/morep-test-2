<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { MButton } from "../morep";
import { showToast } from "../morep/toast";
import { toFailure } from "../../layouts/states";
import {
	applyWorkflow,
	getWorkflow,
	isSendBack,
	type DocumentRow,
	type WorkflowInfo,
} from "../../modules/documents/documents.api";

// The workflow actions open to the user on one document (Approve, Reject, ...), from the workflow engine. Shows
// nothing when no workflow applies. `loaded` gives the workflow (state, who may edit); `done` follows an action.
const props = defineProps<{ doctype: string; name: string; disabled?: boolean }>();
const emit = defineEmits<{ loaded: [info: WorkflowInfo | null]; done: [action: string, doc: DocumentRow] }>();
const info = ref<WorkflowInfo | null>(null);
const busy = ref("");
// The first forward action is the main one; the rest, and send-backs, are secondary.
const main = computed(() => info.value?.actions?.find((a) => !isSendBack(a.action))?.action);

async function load() {
	try {
		info.value = props.name ? await getWorkflow(props.doctype, props.name) : null;
	} catch {
		info.value = null;
	}
	emit("loaded", info.value);
}

async function take(action: string) {
	busy.value = action;
	try {
		const doc = await applyWorkflow(props.doctype, props.name, action);
		showToast(`${action}: done.`);
		await load();
		emit("done", action, doc);
	} catch (cause) {
		showToast(toFailure(cause).message, { tone: "danger" });
	} finally {
		busy.value = "";
	}
}

watch(() => [props.doctype, props.name], load);
onMounted(load);
defineExpose({ reload: load });
</script>

<template>
	<MButton
		v-for="option in info?.actions ?? []"
		:key="option.action"
		:variant="option.action === main ? 'primary' : 'secondary'"
		:loading="busy === option.action"
		:disabled="disabled || Boolean(busy)"
		@click="take(option.action)"
		>{{ option.action }}</MButton
	>
</template>
