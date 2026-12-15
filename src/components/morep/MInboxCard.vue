<script setup lang="ts">
// Figma "Inbox card": amount, who, what for, budget left, risk flags, source document, actions. Inbox cards use
// Secondary "Approve" so a list never has many Primaries (D-11).
defineProps<{ kind: string; amount?: string; title: string; meta?: string; budget?: string }>();
</script>

<template>
	<article class="flex flex-col gap-2 rounded-md border border-line bg-surface-0 p-4">
		<header class="flex items-center gap-2">
			<p class="min-w-0 flex-1 truncate text-label text-muted">{{ kind }}</p>
			<p v-if="amount" class="tabular text-heading text-ink">{{ amount }}</p>
		</header>
		<h3 class="text-body text-ink">{{ title }}</h3>
		<p v-if="meta" class="text-caption text-muted">{{ meta }}</p>
		<p v-if="budget" class="text-caption text-ink">{{ budget }}</p>
		<div v-if="$slots.flags" class="flex flex-wrap gap-2"><slot name="flags" /></div>
		<div v-if="$slots.actions" class="flex flex-wrap gap-2"><slot name="actions" /></div>
	</article>
</template>
