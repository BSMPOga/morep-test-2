<script setup lang="ts">
import MIcon from "./MIcon.vue";
import MAvatar from "./MAvatar.vue";
import NotificationBell from "../ui/NotificationBell.vue";

// Figma "Phone / Top bar" (5:657): back, job title, + New, notifications, avatar. Targets 48 px or more.
defineProps<{ title: string; back?: string; initials: string }>();
const emit = defineEmits<{ new: []; avatar: [] }>();
</script>

<template>
	<header class="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface-0 px-4">
		<RouterLink
			v-if="back"
			:to="back"
			class="flex h-touch w-12 items-center justify-center text-ink"
			aria-label="Back"
		>
			<MIcon name="back" />
		</RouterLink>
		<h1 class="min-w-0 flex-1 truncate px-2 text-heading text-ink">{{ title }}</h1>
		<button type="button" class="flex h-touch items-center gap-2 text-label text-brand" @click="emit('new')">
			<MIcon name="plus" :size="20" />New
		</button>
		<NotificationBell size="touch" />
		<button
			type="button"
			class="flex h-touch w-12 items-center justify-center"
			aria-label="Account"
			@click="emit('avatar')"
		>
			<MAvatar :initials="initials" size="sm" />
		</button>
	</header>
</template>
