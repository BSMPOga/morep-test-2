<script setup lang="ts">
import MIcon from "./MIcon.vue";

// Figma "Top bar" (5:631): 64 px. Breadcrumb · Go to… (Ctrl+K) · New request · My requests · notifications ·
// company switcher · avatar. The menus are passed in slots so the shell owns their content.
defineProps<{ crumbs: { label: string; to?: string }[]; notifications?: number }>();
const emit = defineEmits<{ goTo: [] }>();
</script>

<template>
	<header class="flex h-16 shrink-0 items-center gap-4 border-b border-line bg-surface-0 px-4">
		<nav aria-label="Breadcrumb" class="min-w-0 flex-1">
			<ol class="flex min-w-0 items-center gap-1 text-label text-muted">
				<li
					v-for="(crumb, i) in crumbs"
					:key="i"
					class="flex min-w-0 items-center gap-1"
					:class="i === crumbs.length - 1 ? 'min-w-0' : 'shrink-0'"
				>
					<span v-if="i > 0" aria-hidden="true">/</span>
					<RouterLink v-if="crumb.to && i < crumbs.length - 1" :to="crumb.to" class="hover:text-ink">{{
						crumb.label
					}}</RouterLink>
					<span v-else class="truncate" :aria-current="i === crumbs.length - 1 ? 'page' : undefined">{{
						crumb.label
					}}</span>
				</li>
			</ol>
		</nav>
		<button
			type="button"
			class="flex h-control w-60 shrink-0 items-center gap-2 rounded-md border border-line-strong bg-surface-0 px-2 text-label text-muted hover:border-brand"
			aria-keyshortcuts="Control+K"
			@click="emit('goTo')"
		>
			<MIcon name="search" :size="20" />
			<span class="flex-1 text-left">Go to…</span>
			<span class="text-caption">Ctrl+K</span>
		</button>
		<slot name="new-request" />
		<RouterLink to="/app/home/my-requests" class="shrink-0 text-label text-brand hover:underline"
			>My requests</RouterLink
		>
		<RouterLink
			to="/app/home/approvals"
			class="flex h-control shrink-0 items-center gap-1 px-1 text-label text-brand"
			:aria-label="`Notifications, ${notifications ?? 0} waiting`"
		>
			<MIcon name="bell" :size="20" class="text-ink" />
			<span v-if="notifications">{{ notifications }}</span>
		</RouterLink>
		<slot name="company" />
		<slot name="avatar" />
	</header>
</template>
