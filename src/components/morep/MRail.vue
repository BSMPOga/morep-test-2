<script setup lang="ts">
import { RouterLink } from "vue-router";
import mark from "../../assets/morep-mark.png";
import MIcon from "./MIcon.vue";
import type { IconName } from "./icons";
import MMenu from "./MMenu.vue";
import MMenuItem from "./MMenuItem.vue";
import MMenuLabel from "./MMenuLabel.vue";
import MMenuSeparator from "./MMenuSeparator.vue";

// Figma "Rail" (5:630): 80 px, the M mark, one item per module with an always-visible short label (D-07),
// Help at the bottom. Modules the person can read nothing in are not passed in (G6 permissions).
export interface RailItem {
	key: string;
	label: string;
	icon: IconName;
	to: string;
}
// With `flyout` (the folded shell, 768–1439), items are buttons that open the module menu as a flyout.
defineProps<{
	items: RailItem[];
	active?: string;
	expanded?: string | null;
	flyout?: boolean;
	companyInRail?: boolean;
	showAccount?: boolean;
	companyLabel?: string;
	companyInitials?: string;
	currency?: string;
	profileName?: string;
	profileRole?: string;
	initials?: string;
	email?: string;
}>();
const emit = defineEmits<{ open: [key: string]; signOut: [] }>();
</script>

<template>
	<nav
		aria-label="Modules"
		class="flex h-full w-rail shrink-0 flex-col items-center border-r border-line bg-surface-0 py-4"
	>
		<MMenu v-if="companyInRail" align="start" width="sm">
			<template #trigger>
				<button
					type="button"
					class="mb-4 flex h-12 w-16 flex-col items-center justify-center rounded-sm border border-line text-label text-ink"
					:title="companyLabel"
				>
					<span class="flex items-center gap-1"
						>{{ companyInitials }}<MIcon name="chevron_down" :size="16"
					/></span>
					<span class="text-caption text-muted">{{ currency }}</span>
				</button>
			</template>
			<MMenuLabel><span class="text-caption text-muted">Company</span></MMenuLabel>
			<MMenuItem checked>{{ companyLabel }}</MMenuItem>
			<MMenuSeparator />
			<p class="px-2 py-1 text-caption text-muted">Only companies you have access to are listed.</p>
		</MMenu>
		<div
			v-else
			class="mb-4 flex h-12 w-16 items-center justify-center rounded-sm"
			role="img"
			aria-label="Morep"
		>
			<img :src="mark" alt="" class="size-8 object-contain" />
		</div>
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
		<MMenu v-if="showAccount" align="start" width="sm" placement="top">
			<template #trigger>
				<button
					type="button"
					class="mt-1 flex h-12 w-12 items-center justify-center rounded-md hover:bg-brand-tint"
					:title="`${profileName} · ${profileRole}`"
					aria-label="Account menu"
				>
					<span
						class="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-label text-surface-0"
						>{{ initials }}</span
					>
				</button>
			</template>
			<MMenuLabel
				><span class="block text-label text-ink">{{ profileName }}</span
				><span class="block text-caption text-muted">{{ profileRole }}</span
				><span class="block text-caption text-muted">{{ email }}</span></MMenuLabel
			>
			<MMenuItem icon="user" to="/app/home/profile">My profile</MMenuItem>
			<MMenuItem icon="settings" to="/app/home/preferences">Preferences</MMenuItem>
			<MMenuItem icon="people" to="/app/home/delegation">Delegation</MMenuItem>
			<MMenuItem icon="link" to="/desk/setup">Advanced (classic desk)</MMenuItem>
			<MMenuSeparator />
			<MMenuItem icon="back" @select="emit('signOut')">Sign out</MMenuItem>
		</MMenu>
	</nav>
</template>
