<script setup lang="ts">
import { RouterLink } from "vue-router";
import MIcon from "./MIcon.vue";
import type { IconName } from "./icons";

// Figma "Rail" (5:630): 80 px, the M mark, one item per module with an always-visible short label (D-07),
// Help at the bottom. Modules the person can read nothing in are not passed in (G6 permissions).
export interface RailItem {
	key: string;
	label: string;
	icon: IconName;
	to: string;
}
// With `flyout` (the folded shell, 768–1439), items are buttons that open the module menu as a flyout.
defineProps<{ items: RailItem[]; active?: string; expanded?: string | null; flyout?: boolean }>();
const emit = defineEmits<{ open: [key: string] }>();
</script>

<template>
	<nav
		aria-label="Modules"
		class="flex h-full w-rail shrink-0 flex-col items-center border-r border-line bg-surface-0 py-4"
	>
		<RouterLink to="/app/home" class="mb-4 text-title text-brand" aria-label="Morep home">M</RouterLink>
		<ul class="flex w-full flex-col gap-1 px-1">
			<li v-for="item in items" :key="item.key">
				<component
					:is="flyout ? 'button' : RouterLink"
					:to="flyout ? undefined : item.to"
					:type="flyout ? 'button' : undefined"
					class="flex min-h-touch w-full flex-col items-center justify-center gap-1 rounded-md py-2 text-caption"
					:class="
						item.key === active
							? 'bg-brand-tint text-brand'
							: 'text-muted hover:bg-surface-100 hover:text-ink'
					"
					:aria-current="item.key === active ? 'page' : undefined"
					:aria-expanded="flyout ? expanded === item.key : undefined"
					@click="emit('open', item.key)"
				>
					<MIcon :name="item.icon" :size="20" />
					<span>{{ item.label }}</span>
				</component>
			</li>
		</ul>
		<RouterLink
			to="/app/help"
			class="mt-auto flex min-h-touch w-full flex-col items-center justify-center gap-1 rounded-md text-caption text-muted hover:text-ink"
		>
			<MIcon name="help" :size="20" />
			<span>Help</span>
		</RouterLink>
	</nav>
</template>
