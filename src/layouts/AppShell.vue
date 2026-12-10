<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import MRail from "../components/morep/MRail.vue";
import MModuleMenu from "../components/morep/MModuleMenu.vue";
import MTopBar from "../components/morep/MTopBar.vue";
import MPhoneTopBar from "../components/morep/MPhoneTopBar.vue";
import MPhoneTabBar from "../components/morep/MPhoneTabBar.vue";
import MCommandPalette, { type PaletteEntry } from "../components/morep/MCommandPalette.vue";
import MMenu from "../components/morep/MMenu.vue";
import MMenuItem from "../components/morep/MMenuItem.vue";
import MMenuLabel from "../components/morep/MMenuLabel.vue";
import MMenuSeparator from "../components/morep/MMenuSeparator.vue";
import MAvatar from "../components/morep/MAvatar.vue";
import MButton from "../components/morep/MButton.vue";
import MIcon from "../components/morep/MIcon.vue";
import MToastHost from "../components/morep/MToastHost.vue";
import MBottomSheet from "../components/morep/MBottomSheet.vue";
import { MODULES, NEW_REQUESTS, jobOfPath, moduleOfPath, type NavModule } from "../shell/nav";
import { company, firstName, initials, loadMe, me, persona, railModules, resetMe } from "../shell/me";
import { useShellMode } from "../shell/breakpoint";
import { useGoTo } from "../shell/goto";
import { SCREEN_ROUTES } from "../shell/screen-routes";
import { grants, clearGrants } from "../modules/access/access";
import { clearSession } from "../session";
import { currencySymbol } from "../shared/format";

// The Morep shell (Figma page 05, IA.1.x): rail (80) + module menu (232) + content at ≥1440; rail + flyout menu at
// 1024–1439; phone top bar + tab bar below 768. Each job screen renders in the content area.
const route = useRoute();
const router = useRouter();
const mode = useShellMode();
const flyout = ref<string | null>(null);
const paletteOpen = ref(false);
const query = ref("");
const phoneSheet = ref<"new" | "me" | null>(null);
const goTo = useGoTo(query);

onMounted(() => {
	void loadMe().catch(() => undefined);
	window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
function onKey(event: KeyboardEvent) {
	if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
		event.preventDefault();
		paletteOpen.value = true;
	}
}
// Keyboard focus never falls back to the page body (AT-14): after a new screen opens, or Go to closes without a
// target to return to, focus moves to the content area, so the next Tab starts on the screen's own controls.
function focusMain() {
	setTimeout(() => {
		const main = document.getElementById("main");
		const active = document.activeElement;
		if (!main || (active && active !== document.body && main.contains(active))) return;
		if (active && active !== document.body && !document.querySelector("[role=dialog]")?.contains(active))
			return;
		main.focus({ preventScroll: true });
	});
}
watch(paletteOpen, (open) => {
	if (!open) {
		query.value = "";
		focusMain();
	}
});
watch(
	() => route.path,
	() => {
		flyout.value = null;
		phoneSheet.value = null;
		void nextTick(focusMain);
	},
);

const activeModule = computed<NavModule>(() => moduleOfPath(route.path) ?? MODULES[0]!);
const activeJob = computed(() => jobOfPath(route.path, activeModule.value) ?? jobOfPath(route.path));
const menuModule = computed(() =>
	flyout.value ? MODULES.find((m) => m.key === flyout.value) : activeModule.value,
);
// Phone title (IA.1.8): a module's start screen is titled with the module ("Home"), other screens with the job.
const screenTitle = computed(
	() =>
		(route.path === activeModule.value.groups[0]?.jobs[0]?.to ? activeModule.value.label : undefined) ??
		(route.meta.title as string | undefined) ??
		activeJob.value?.label ??
		SCREEN_ROUTES[route.matched.at(-1)?.path ?? ""]?.title ??
		"",
);
const crumbs = computed(() => {
	const list: { label: string; to?: string }[] = [
		{ label: activeModule.value.label, to: activeModule.value.groups[0]?.jobs[0]?.to },
	];
	if (activeJob.value) list.push({ label: activeJob.value.label, to: activeJob.value.to });
	if (route.meta.title && route.meta.title !== activeJob.value?.label)
		list.push({ label: String(route.meta.title) });
	return list;
});
const railItems = computed(() =>
	railModules.value.map((m) => ({
		key: m.key,
		label: m.label,
		icon: m.icon,
		to: m.groups[0]?.jobs[0]?.to ?? "/app/home",
	})),
);
const newRequests = computed(() =>
	NEW_REQUESTS.filter((a) => a.resource === "any" || grants.value.some((g) => g.resource === a.resource)),
);
const companyLabel = computed(() =>
	company.value ? `${company.value.name} · ${currencySymbol(company.value.currency)}` : "Company",
);
const who = computed(() => `${firstName.value} (${persona.value.role})`);
const phoneTab = computed(() => {
	const p = route.path;
	if (p.startsWith("/app/home/approvals")) return "inbox";
	if (p.startsWith("/app/home/my-requests")) return "requests";
	if (p.startsWith("/app/home/profile")) return "me";
	if (p.startsWith("/app/stock/receive")) return "scan";
	return p === "/app/home" ? "home" : undefined;
});

function openModule(key: string) {
	if (mode.value === "folded") flyout.value = flyout.value === key ? null : key;
}
function choose(entry: PaletteEntry) {
	void router.push(goTo.target(entry));
}
function signOut() {
	clearSession();
	clearGrants();
	resetMe();
	void router.push("/login");
}
</script>

<template>
	<div class="flex h-dvh overflow-hidden bg-surface-100 text-ink">
		<a
			href="#main"
			class="sr-only z-50 rounded-md bg-surface-0 px-4 py-2 text-label text-brand focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
			>Skip to content</a
		>
		<template v-if="mode !== 'phone'">
			<MRail
				:items="railItems"
				:active="activeModule.key"
				:flyout="mode === 'folded'"
				:expanded="flyout"
				@open="openModule"
			/>
			<MModuleMenu
				v-if="mode === 'desktop' && menuModule"
				:title="menuModule.label"
				:groups="menuModule.groups"
				:active-to="activeJob?.to"
			/>
			<div v-else-if="flyout && menuModule" class="fixed inset-y-0 left-rail z-30 shadow-overlay">
				<MModuleMenu :title="menuModule.label" :groups="menuModule.groups" :active-to="activeJob?.to" />
			</div>
			<div v-if="flyout" class="fixed inset-0 z-20" aria-hidden="true" @click="flyout = null" />
			<div class="flex min-w-0 flex-1 flex-col">
				<MTopBar :crumbs="crumbs" :notifications="0" @go-to="paletteOpen = true">
					<template #new-request>
						<MMenu align="start" width="sm">
							<template #trigger><MButton variant="secondary" icon="plus">New request</MButton></template>
							<MMenuItem v-for="item in newRequests" :key="item.label" :icon="item.icon" :to="item.to">{{
								item.label
							}}</MMenuItem>
						</MMenu>
					</template>
					<template #company>
						<MMenu>
							<template #trigger>
								<button
									type="button"
									class="flex h-control shrink-0 items-center gap-1 px-1 text-label text-ink"
								>
									{{ companyLabel }}<MIcon name="chevron_down" :size="16" />
								</button>
							</template>
							<MMenuLabel><span class="text-caption text-muted">Company</span></MMenuLabel>
							<MMenuItem checked>{{ companyLabel }}</MMenuItem>
							<MMenuSeparator />
							<p class="px-2 py-1 text-caption text-muted">Only companies you have access to are listed.</p>
						</MMenu>
					</template>
					<template #avatar>
						<MMenu>
							<template #trigger>
								<button
									type="button"
									class="flex h-control shrink-0 items-center gap-2 text-label text-ink"
									aria-label="Account menu"
								>
									<MAvatar :initials="initials" />
									<span class="max-w-48 truncate">{{ who }}</span>
								</button>
							</template>
							<MMenuLabel>
								<span class="text-label text-ink">{{ me?.name || persona.name }} · {{ persona.role }}</span>
							</MMenuLabel>
							<MMenuSeparator />
							<MMenuItem icon="user" to="/app/home/profile">My profile</MMenuItem>
							<MMenuItem icon="settings" to="/app/home/preferences">Preferences</MMenuItem>
							<MMenuItem icon="people" to="/app/home/delegation">Delegation</MMenuItem>
							<MMenuItem icon="link" to="/desk/setup">Advanced (classic desk)</MMenuItem>
							<MMenuSeparator />
							<MMenuItem icon="back" @select="signOut">Sign out</MMenuItem>
						</MMenu>
					</template>
				</MTopBar>
				<main id="main" tabindex="-1" class="min-h-0 flex-1 overflow-y-auto focus:outline-none">
					<RouterView />
				</main>
			</div>
		</template>
		<div v-else class="flex min-w-0 flex-1 flex-col">
			<MPhoneTopBar
				:title="screenTitle || 'Home'"
				:initials="initials"
				@new="phoneSheet = 'new'"
				@avatar="phoneSheet = 'me'"
			/>
			<main id="main" tabindex="-1" class="min-h-0 flex-1 overflow-y-auto focus:outline-none">
				<RouterView />
			</main>
			<MPhoneTabBar :active="phoneTab" />
			<MBottomSheet
				:open="phoneSheet === 'new'"
				title="New request"
				@update:open="phoneSheet = $event ? 'new' : null"
			>
				<nav class="flex flex-col">
					<RouterLink
						v-for="item in newRequests"
						:key="item.label"
						:to="item.to"
						class="flex h-touch items-center gap-2 px-2 text-body text-ink"
						><MIcon :name="item.icon" />{{ item.label }}</RouterLink
					>
				</nav>
			</MBottomSheet>
			<MBottomSheet :open="phoneSheet === 'me'" :title="who" @update:open="phoneSheet = $event ? 'me' : null">
				<div class="flex flex-col">
					<RouterLink to="/app/home/profile" class="flex h-touch items-center gap-2 px-2 text-body"
						>My profile</RouterLink
					>
					<RouterLink to="/app/home/delegation" class="flex h-touch items-center gap-2 px-2 text-body"
						>Delegation</RouterLink
					>
					<button
						type="button"
						class="flex h-touch items-center gap-2 px-2 text-body text-ink"
						@click="signOut"
					>
						Sign out
					</button>
				</div>
			</MBottomSheet>
		</div>
		<MCommandPalette
			v-model:open="paletteOpen"
			v-model:query="query"
			:sections="goTo.sections.value"
			:loading="goTo.loading.value"
			@choose="choose"
		/>
		<MToastHost />
	</div>
</template>
