<script setup lang="ts">
import MDocumentChain, { type ChainNode } from "./MDocumentChain.vue";

// PT-01 Job screen anatomy: title (the job in plain words) · status chip · secondary actions · one Primary at the
// top right · document chain · status line ("status · who · date with year, 24 h").
defineProps<{ title: string; statusLine?: string; subtitle?: string; chain?: ChainNode[] }>();
</script>

<template>
	<header class="flex flex-col gap-2">
		<div class="flex flex-wrap items-center gap-4">
			<div class="flex min-w-0 flex-1 items-center gap-4">
				<h1 class="truncate text-heading text-ink md:text-title">{{ title }}</h1>
				<slot name="status" />
			</div>
			<div v-if="$slots.actions" class="flex shrink-0 items-center gap-4"><slot name="actions" /></div>
		</div>
		<MDocumentChain v-if="chain?.length" :nodes="chain" />
		<p v-if="statusLine" class="text-label text-muted" data-status-line>{{ statusLine }}</p>
		<p v-if="subtitle" class="text-label text-muted">{{ subtitle }}</p>
		<slot />
	</header>
</template>
