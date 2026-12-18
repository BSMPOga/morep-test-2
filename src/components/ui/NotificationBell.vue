<script setup lang="ts">
import { onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import { MIcon, MMenu, MMenuItem, MMenuLabel, MMenuSeparator } from "../morep";
import {
	bell,
	markAllRead,
	markRead,
	notificationLink,
	refreshBell,
} from "../../modules/notifications/notifications.api";
import type { NotificationLogRow } from "../../shared/notifications";
import { formatDateTime } from "../../shared/format";

// The bell: the user's latest notifications, polled each minute. Opening one marks it read and goes to its record.
defineProps<{ size?: "md" | "touch" }>();
const router = useRouter();
let timer: ReturnType<typeof setInterval> | undefined;

async function open(row: NotificationLogRow) {
	await refreshBell(markRead(row.id));
	await router.push(notificationLink(row));
}

onMounted(() => {
	void refreshBell();
	timer = setInterval(() => void refreshBell(), 60_000);
});
onUnmounted(() => clearInterval(timer));
</script>

<template>
	<MMenu align="end" width="md">
		<template #trigger>
			<button
				type="button"
				class="relative flex shrink-0 items-center justify-center rounded-sm text-ink"
				:class="size === 'touch' ? 'h-touch w-12' : 'h-control w-10'"
				:aria-label="bell.unread ? `Notifications, ${bell.unread} unread` : 'Notifications'"
			>
				<MIcon name="bell" :size="20" />
				<span
					v-if="bell.unread"
					class="absolute right-0 top-0 min-w-4 rounded-full bg-danger px-1 text-center text-caption leading-4 text-surface-0"
					>{{ bell.unread > 99 ? "99+" : bell.unread }}</span
				>
			</button>
		</template>
		<MMenuLabel><span class="text-caption text-muted">Notifications</span></MMenuLabel>
		<MMenuItem :disabled="!bell.unread" icon="check" @select="refreshBell(markAllRead())">
			{{ bell.unread ? `Mark all as read (${bell.unread})` : "No unread notifications" }}
		</MMenuItem>
		<MMenuSeparator v-if="bell.rows.length" />
		<MMenuItem v-for="row in bell.rows" :key="row.id" @select="open(row)">
			<span class="flex min-w-0 flex-col">
				<span class="truncate" :class="row.read ? 'text-muted' : 'text-ink'">{{ row.subject }}</span>
				<span class="truncate text-caption text-muted"
					>{{ row.documentType }} {{ row.documentName }} · {{ formatDateTime(row.createdAt) }}</span
				>
			</span>
		</MMenuItem>
		<p v-if="!bell.rows.length" class="px-2 py-1 text-caption text-muted">Nothing yet.</p>
	</MMenu>
</template>
