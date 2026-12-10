<script setup lang="ts">
// Proposed "Annotation panel" (D-35): build notes beside a screen (job, FRD and BR IDs, DocTypes, posting on submit
// and reverse, roles, fit key, metric, Given/When/Then). Shown on /dev pages only, never to end users.
defineProps<{ title: string; notes: { label: string; text: string }[] }>();
</script>

<template>
	<aside
		class="flex w-full max-w-sm flex-col gap-2 rounded-md border border-line bg-surface-0 p-4"
		aria-label="Build notes"
	>
		<h2 class="text-heading text-ink">{{ title }}</h2>
		<dl class="flex flex-col gap-2">
			<template v-for="note in notes" :key="note.label">
				<dt class="text-label text-muted">{{ note.label }}</dt>
				<dd class="text-caption text-ink">{{ note.text }}</dd>
			</template>
		</dl>
	</aside>
</template>
