<script setup lang="ts">
import { reactive } from "vue";
import MIcon from "./MIcon.vue";

// Proposed "Menu / Module" (21:353): 232 px next to the rail. Groups of jobs, not doctypes; each group folds.
// At 1280 and below it opens as a flyout from the rail (the shell positions it).
export interface ModuleMenuGroup {
	label: string;
	jobs: { label: string; to: string }[];
}
defineProps<{ title: string; groups: ModuleMenuGroup[]; activeTo?: string }>();
const folded = reactive<Record<string, boolean>>({});
</script>

<template>
	<nav
		:aria-label="title"
		class="flex h-full w-menu shrink-0 flex-col gap-2 overflow-y-auto border-r border-line bg-surface-0 px-4 py-4"
	>
		<h2 class="px-2 text-heading text-ink">{{ title }}</h2>
		<section v-for="group in groups" :key="group.label" class="flex flex-col">
			<button
				type="button"
				class="flex h-8 items-center gap-1 px-1 text-caption text-muted hover:text-ink"
				:aria-expanded="!folded[group.label]"
				@click="folded[group.label] = !folded[group.label]"
			>
				<MIcon :name="folded[group.label] ? 'chevron_right' : 'chevron_down'" :size="16" />
				{{ group.label }}
			</button>
			<ul v-show="!folded[group.label]" class="flex flex-col">
				<li v-for="job in group.jobs" :key="job.label + job.to">
					<RouterLink
						:to="job.to"
						class="flex h-8 items-center truncate rounded-sm px-2 text-label"
						:class="job.to === activeTo ? 'bg-brand-tint text-brand' : 'text-ink hover:bg-surface-100'"
						:aria-current="job.to === activeTo ? 'page' : undefined"
					>
						{{ job.label }}
					</RouterLink>
				</li>
			</ul>
		</section>
	</nav>
</template>
