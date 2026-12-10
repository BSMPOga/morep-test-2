<script setup lang="ts">
// A section card: flat, 1 px line border, 10 px radius (D-26: cards are flat). Optional heading and header actions.
defineProps<{ title?: string; tag?: string }>();
</script>

<template>
	<component
		:is="tag ?? 'section'"
		class="flex flex-col gap-4 rounded-md border border-line bg-surface-0 p-4"
	>
		<header v-if="title || $slots.actions || $slots.title" class="flex items-center justify-between gap-4">
			<h2 class="text-heading text-ink">
				<slot name="title">{{ title }}</slot>
			</h2>
			<div v-if="$slots.actions" class="flex items-center gap-2"><slot name="actions" /></div>
		</header>
		<slot />
	</component>
</template>
