<script setup lang="ts">
import MIcon from "./MIcon.vue";
import type { IconName } from "./icons";

// Figma "Phone / Tab bar" (5:787): Home, Inbox, Scan, Requests, Me. 72×56 targets.
const TABS: { key: string; label: string; icon: IconName; to: string }[] = [
	{ key: "home", label: "Home", icon: "home", to: "/app/home" },
	{ key: "inbox", label: "Inbox", icon: "inbox", to: "/app/home/approvals" },
	{ key: "scan", label: "Scan", icon: "scan", to: "/app/stock/receive" },
	{ key: "requests", label: "Requests", icon: "doc", to: "/app/home/my-requests" },
];
defineProps<{ active?: string }>();
defineEmits<{ me: [] }>();
</script>

<template>
	<nav
		aria-label="Main"
		class="flex h-16 shrink-0 items-stretch justify-around border-t border-line bg-surface-0 px-2 py-1"
	>
		<RouterLink
			v-for="tab in TABS"
			:key="tab.key"
			:to="tab.to"
			class="flex w-tab flex-col items-center justify-center gap-1 rounded-md text-caption"
			:class="tab.key === active ? 'bg-brand-tint text-brand' : 'text-muted'"
			:aria-current="tab.key === active ? 'page' : undefined"
		>
			<MIcon :name="tab.icon" :size="20" />
			{{ tab.label }}
		</RouterLink>
		<button
			type="button"
			class="flex w-tab flex-col items-center justify-center gap-1 rounded-md text-caption text-muted"
			@click="$emit('me')"
		>
			<MIcon name="user" :size="20" />
			Me
		</button>
	</nav>
</template>
