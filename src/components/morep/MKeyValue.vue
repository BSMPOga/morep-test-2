<script setup lang="ts">
// Label/value pairs for side cards (Supplier: Score, Open POs, Bank details). Values may be replaced by slot
// `value-<index>`.
defineProps<{ items: { label: string; value: string }[] }>();
</script>

<template>
	<dl class="grid grid-cols-2 gap-x-4 gap-y-2">
		<template v-for="(item, i) in items" :key="i">
			<dt class="text-body-list text-muted">{{ item.label }}</dt>
			<dd class="text-body-list text-ink">
				<slot :name="`value-${i}`">{{ item.value }}</slot>
			</dd>
		</template>
	</dl>
</template>
