<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from "vue-router";
import MIcon from "./MIcon.vue";
import MSkeleton from "./MSkeleton.vue";

// PT-18 / Figma "Metric tile": number, plain definition, last refresh, source count, owner, link to the documents.
defineProps<{
	label: string;
	value?: string;
	change?: string;
	definition?: string;
	refresh?: string;
	to?: RouteLocationRaw;
	linkLabel?: string;
	loading?: boolean;
}>();
</script>

<template>
	<article
		class="flex flex-col gap-1 rounded-md border border-line bg-surface-0 p-4"
		:aria-busy="loading || undefined"
	>
		<h3 class="text-label text-muted">{{ label }}</h3>
		<MSkeleton v-if="loading" class="my-1 h-8 w-1/2" />
		<p v-else class="tabular break-words text-title text-ink">{{ value }}</p>
		<p v-if="change" class="text-caption text-ink">{{ change }}</p>
		<p v-if="definition" class="text-caption text-muted">{{ definition }}</p>
		<p v-if="refresh" class="text-caption text-muted">{{ refresh }}</p>
		<RouterLink
			v-if="to"
			:to="to"
			class="mt-1 inline-flex items-center gap-1 text-label text-brand hover:underline"
		>
			{{ linkLabel ?? "Open documents" }}<MIcon name="chevron_right" :size="16" />
		</RouterLink>
		<slot />
	</article>
</template>
