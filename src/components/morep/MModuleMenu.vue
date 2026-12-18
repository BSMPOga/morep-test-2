<script setup lang="ts">
import { onMounted, reactive } from "vue";
import MIcon from "./MIcon.vue";
import MMenu from "./MMenu.vue";
import MMenuItem from "./MMenuItem.vue";
import MMenuLabel from "./MMenuLabel.vue";
import MMenuSeparator from "./MMenuSeparator.vue";

// Proposed "Menu / Module" (21:353): 232 px next to the rail. Groups of jobs, not doctypes; each group folds.
// At 1280 and below it opens as a flyout from the rail (the shell positions it).
export interface ModuleMenuGroup {
	label: string;
	jobs: { label: string; to: string }[];
}
defineProps<{
	title: string;
	groups: ModuleMenuGroup[];
	activeTo?: string;
	flyout?: boolean;
	companyLabel?: string;
	initials?: string;
	name?: string;
	role?: string;
	email?: string;
}>();
const emit = defineEmits<{ signOut: [] }>();
const folded = reactive<Record<string, boolean>>({});

// The menu's width can be dragged (or set with the arrow keys) between 232 and 400 px, and is remembered.
const MIN = 232;
const MAX = 400;
const KEY = "morep.menuWidth";
const setWidth = (px: number) => {
	const width = Math.round(Math.min(MAX, Math.max(MIN, px)));
	document.documentElement.style.setProperty("--size-menu", `${width}px`);
	localStorage.setItem(KEY, String(width));
	return width;
};
const current = () =>
	parseInt(getComputedStyle(document.documentElement).getPropertyValue("--size-menu")) || 272;
onMounted(() => {
	const saved = Number(localStorage.getItem(KEY));
	if (saved) setWidth(saved);
});
function drag(start: PointerEvent) {
	const from = current();
	const move = (e: PointerEvent) => setWidth(from + e.clientX - start.clientX);
	const stop = () => {
		window.removeEventListener("pointermove", move);
		window.removeEventListener("pointerup", stop);
		document.body.style.removeProperty("user-select");
	};
	document.body.style.userSelect = "none";
	window.addEventListener("pointermove", move);
	window.addEventListener("pointerup", stop);
}
const nudge = (by: number) => setWidth(current() + by);
</script>

<template>
	<nav
		:aria-label="title"
		class="relative flex h-full w-menu shrink-0 flex-col border-r border-line bg-surface-0 p-4"
	>
		<div
			v-if="!flyout"
			role="separator"
			aria-orientation="vertical"
			aria-label="Resize the menu"
			tabindex="0"
			class="absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize hover:bg-brand/20 focus:bg-brand/20 focus:outline-none"
			@pointerdown.prevent="drag"
			@dblclick="setWidth(272)"
			@keydown.left.prevent="nudge(-16)"
			@keydown.right.prevent="nudge(16)"
		/>
		<MMenu v-if="!flyout" align="start" width="sm">
			<template #trigger>
				<button
					type="button"
					class="mb-4 flex h-7 items-center gap-1 self-start rounded-sm px-2 text-label text-ink"
				>
					<span class="truncate">{{ companyLabel }}</span
					><MIcon name="chevron_down" :size="16" />
				</button>
			</template>
			<MMenuLabel><span class="text-caption text-muted">Company</span></MMenuLabel>
			<MMenuItem checked>{{ companyLabel }}</MMenuItem>
			<MMenuSeparator />
			<p class="px-2 py-1 text-caption text-muted">Only companies you have access to are listed.</p>
		</MMenu>
		<div class="min-h-0 flex-1 overflow-y-auto">
			<h2 class="px-2 text-heading text-ink">{{ title }}</h2>
			<section v-for="group in groups" :key="group.label" class="mt-2 flex flex-col">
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
		</div>
		<div v-if="title !== 'Home'" class="border-t border-line pt-2">
			<RouterLink
				to="/app/home/my-requests"
				class="flex h-7 items-center rounded-sm px-2 text-label text-ink hover:bg-brand-tint"
				>My requests</RouterLink
			>
		</div>
		<MMenu v-if="!flyout" align="start" width="sm" placement="top">
			<template #trigger>
				<button
					type="button"
					class="mt-2 flex h-14 w-full items-center gap-2 rounded-md border-t border-line px-2 hover:bg-brand-tint focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
					aria-label="Account menu"
				>
					<span
						class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-label text-surface-0"
						>{{ initials }}</span
					>
					<span class="min-w-0 flex-1 text-left"
						><span class="block truncate text-label text-ink">{{ name }}</span
						><span class="block truncate text-caption text-muted">{{ role }}</span></span
					>
					<MIcon name="more" :size="16" class="text-muted" />
				</button>
			</template>
			<MMenuLabel
				><span class="block text-label text-ink">{{ name }}</span
				><span class="block text-caption text-muted">{{ role }}</span
				><span class="block text-caption text-muted">{{ email }}</span></MMenuLabel
			>
			<MMenuItem icon="settings" to="/app/settings/preferences">Preferences</MMenuItem>
			<MMenuItem icon="link" to="/desk/setup">Advanced (classic desk)</MMenuItem>
			<MMenuSeparator />
			<MMenuItem icon="back" @select="emit('signOut')">Sign out</MMenuItem>
		</MMenu>
	</nav>
</template>
