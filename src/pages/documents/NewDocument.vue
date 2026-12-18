<script setup lang="ts">
import { onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { useAction } from "../../layouts/states";
import { createDocument } from "../../modules/documents/documents.api";

// A /new link for a document with no job screen of its own: a draft is made and its full form opens, every field and
// the custom fields with it.
const route = useRoute();
const router = useRouter();
const make = useAction(async () => {
	const doc = await createDocument(String(route.meta.doctype));
	await router.replace(`${String(route.meta.detailPath)}/${encodeURIComponent(doc.name)}`);
});
onMounted(() => void make.run());
</script>

<template>
	<JobPage
		:title="`New ${String(route.meta.documentLabel ?? route.meta.doctype).toLowerCase()}`"
		:state="make.failure.value?.state ?? 'loading'"
		:failure="make.failure.value"
		@retry="make.run()"
	/>
</template>
