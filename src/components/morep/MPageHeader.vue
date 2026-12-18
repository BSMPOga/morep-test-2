<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import MDocumentChain, { type ChainNode } from "./MDocumentChain.vue";
import MIcon from "./MIcon.vue";
import { backFor } from "../../layouts/back";

// PT-01 Job screen anatomy: title (the job in plain words) · status chip · secondary actions · one Primary at the
// top right · document chain · status line ("status · who · date with year, 24 h").
defineProps<{ title: string; statusLine?: string; subtitle?: string; chain?: ChainNode[] }>();
const route = useRoute();
const back = computed(() => (route ? backFor(route.path) : null));
</script>

<template>
	<header class="flex flex-col gap-2">
		<RouterLink
			v-if="back"
			:to="back.to"
			class="inline-flex w-fit items-center gap-1 text-label text-muted hover:text-brand"
			data-back
			><MIcon name="back" />{{ back.label }}</RouterLink
		>
		<div class="flex flex-wrap items-center gap-4">
			<div class="flex min-w-0 flex-1 basis-64 items-center gap-4">
				<h1 class="truncate text-heading text-ink md:text-title">{{ title }}</h1>
				<slot name="status" />
			</div>
			<div v-if="$slots.actions" class="flex min-w-0 max-w-full flex-wrap items-center gap-2 md:gap-4">
				<slot name="actions" />
			</div>
		</div>
		<MDocumentChain v-if="chain?.length" :nodes="chain" />
		<p v-if="statusLine" class="text-label text-muted" data-status-line>{{ statusLine }}</p>
		<p v-if="subtitle" class="text-label text-muted">{{ subtitle }}</p>
		<slot />
	</header>
</template>
