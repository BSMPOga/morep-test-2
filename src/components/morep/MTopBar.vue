<script setup lang="ts">
import MIcon from "./MIcon.vue";
import NotificationBell from "../ui/NotificationBell.vue";
import MMenu from "./MMenu.vue";
import MMenuItem from "./MMenuItem.vue";
import MMenuLabel from "./MMenuLabel.vue";
import MMenuSeparator from "./MMenuSeparator.vue";

defineProps<{ crumbs: { label: string; to?: string }[]; companyLabel?: string }>();
const emit = defineEmits<{ goTo: [] }>();
</script>

<template>
	<header class="top-bar-grid grid h-16 shrink-0 items-center border-b border-line bg-surface-0 px-8">
		<nav aria-label="Breadcrumb" class="min-w-0 overflow-hidden pr-4">
			<ol class="flex w-full min-w-0 items-center gap-1 overflow-hidden text-label text-muted">
				<li
					v-for="(crumb, i) in crumbs"
					:key="i"
					class="flex min-w-0 max-w-full items-center gap-1"
					:class="i === crumbs.length - 1 ? 'min-w-0 flex-1' : 'min-w-0 shrink'"
				>
					<span v-if="i > 0" aria-hidden="true">/</span>
					<RouterLink
						v-if="crumb.to && i < crumbs.length - 1"
						:to="crumb.to"
						class="block min-w-0 max-w-full truncate hover:text-ink"
						:title="crumb.label"
						>{{ crumb.label }}</RouterLink
					>
					<span v-else class="truncate" :aria-current="i === crumbs.length - 1 ? 'page' : undefined">{{
						crumb.label
					}}</span>
				</li>
			</ol>
		</nav>
		<button
			type="button"
			class="top-search flex h-control min-w-0 items-center gap-2 justify-self-center rounded-sm border border-line-strong bg-surface-100 px-2 text-muted hover:border-brand"
			aria-keyshortcuts="Control+K"
			@click="emit('goTo')"
		>
			<MIcon name="search" :size="20" />
			<span class="flex-1 text-left text-body">Go to…</span>
			<span class="text-caption">Ctrl+K</span>
		</button>
		<div class="flex items-center gap-4 justify-self-end">
			<MMenu v-if="companyLabel" align="end" width="sm">
				<template #trigger>
					<button
						type="button"
						class="flex h-control max-w-48 items-center gap-1 rounded-sm px-2 text-label text-ink"
						:title="companyLabel"
					>
						<span class="truncate">{{ companyLabel }}</span>
						<MIcon name="chevron_down" :size="16" />
					</button>
				</template>
				<MMenuLabel><span class="text-caption text-muted">Company</span></MMenuLabel>
				<MMenuItem checked>{{ companyLabel }}</MMenuItem>
				<MMenuSeparator />
				<p class="px-2 py-1 text-caption text-muted">Only companies you have access to are listed.</p>
			</MMenu>
			<NotificationBell />
		</div>
	</header>
</template>
