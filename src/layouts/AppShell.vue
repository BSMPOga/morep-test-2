<script setup lang="ts">
import { loadWaiting, waitingCount } from "../screens/home/waiting";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import MRail from "../components/morep/MRail.vue";
import MModuleMenu from "../components/morep/MModuleMenu.vue";
import MTopBar from "../components/morep/MTopBar.vue";
import MPhoneTopBar from "../components/morep/MPhoneTopBar.vue";
import MPhoneTabBar from "../components/morep/MPhoneTabBar.vue";
import MCommandPalette, { type PaletteEntry } from "../components/morep/MCommandPalette.vue";
import MToastHost from "../components/morep/MToastHost.vue";
import MBottomSheet from "../components/morep/MBottomSheet.vue";
import MNewRequestPanel from "../components/morep/MNewRequestPanel.vue";
import { MODULES, jobOfPath, moduleOfPath, type NavModule } from "../shell/nav";
import { company, firstName, initials, loadMe, me, persona, railModules, resetMe } from "../shell/me";
import { useShellMode } from "../shell/breakpoint";
import { useGoTo } from "../shell/goto";
import { SCREEN_ROUTES } from "../shell/screen-routes";
import { can, grants, clearGrants } from "../modules/access/access";
import { clearSession } from "../session";
import { currencySymbol } from "../shared/format";

// The Morep shell (Figma page 05, IA.1.x): rail (80) + module menu (232) + content at ≥1440; rail + flyout menu at
// 768–1439; phone top bar + tab bar below 768. Each job screen renders in the content area.
const route = useRoute();
const router = useRouter();
const mode = useShellMode();
const flyout = ref<string | null>(null);
const paletteOpen = ref(false);
const query = ref("");
const phoneSheet = ref<"new" | "me" | null>(null);
const newRequestOpen = ref(false);
const goTo = useGoTo(query);

onMounted(() => {
	void loadMe().catch(() => undefined);
	window.addEventListener("keydown", onKey);
	window.addEventListener("morep:new-request", openNewRequest);
});
onBeforeUnmount(() => {
	window.removeEventListener("keydown", onKey);
	window.removeEventListener("morep:new-request", openNewRequest);
});
function openNewRequest() {
	newRequestOpen.value = true;
}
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
const companyLabel = computed(() =>
	company.value ? `${company.value.name} · ${currencySymbol(company.value.currency)}` : "Company",
);
const companyInitials = computed(() =>
	company.value
		? company.value.name
				.split(" ")
				.map((part) => part[0])
				.join("")
				.slice(0, 2)
				.toUpperCase()
		: "CO",
);
const companyCurrency = computed(() => (company.value ? currencySymbol(company.value.currency) : ""));
const who = computed(() => `${firstName.value} (${persona.value.role})`);
const phoneTab = computed(() => {
	const p = route.path;
	if (p.startsWith("/app/home/approvals")) return "inbox";
	if (p.startsWith("/app/home/my-requests")) return "requests";
	if (p.startsWith("/app/stock/receive")) return "scan";
	return p === "/app/home" ? "home" : undefined;
});

function openModule(key: string) {
	if (mode.value !== "desktop" && mode.value !== "phone") flyout.value = flyout.value === key ? null : key;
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
// The bell's count: what is really waiting on this person (refreshed when their access is known).
watch(grants, () => void loadWaiting().catch(() => (waitingCount.value = 0)), { immediate: true });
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
				:flyout="mode !== 'desktop'"
				:company-in-rail="mode === 'folded'"
				:show-account="mode !== 'desktop'"
				:expanded="flyout"
				:company-label="companyLabel"
				:company-initials="companyInitials"
				:currency="companyCurrency"
				:profile-name="me?.name || persona.name"
				:profile-role="persona.role"
				:initials="initials"
				:email="me?.id"
				@open="openModule"
				@sign-out="signOut"
			/>
			<MModuleMenu
				v-if="mode === 'desktop' && menuModule"
				:title="menuModule.label"
				:groups="menuModule.groups"
				:active-to="activeJob?.to"
				:flyout="false"
				:company-label="companyLabel"
				:initials="initials"
				:name="me?.name || persona.name"
				:role="persona.role"
				:email="me?.id"
				@sign-out="signOut"
			/>
			<div v-else-if="flyout && menuModule" class="fixed inset-y-0 left-rail z-30 shadow-overlay">
				<MModuleMenu
					:title="menuModule.label"
					:groups="menuModule.groups"
					:active-to="activeJob?.to"
					:flyout="true"
					:company-label="companyLabel"
					:initials="initials"
					:name="me?.name || persona.name"
					:role="persona.role"
					:email="me?.id"
					@sign-out="signOut"
				/>
			</div>
			<div v-if="flyout" class="fixed inset-0 z-20" aria-hidden="true" @click="flyout = null" />
			<div class="flex min-w-0 flex-1 flex-col">
				<MTopBar
					:crumbs="crumbs"
					:notifications="waitingCount"
					:company-label="mode === 'tablet' ? companyLabel : undefined"
					@go-to="paletteOpen = true"
				/>
				<main id="main" tabindex="-1" class="min-h-0 flex-1 overflow-y-auto focus:outline-none">
					<RouterView :key="route.path" />
				</main>
			</div>
		</template>
		<div v-else class="flex min-w-0 flex-1 flex-col">
			<MPhoneTopBar
				:title="screenTitle || 'Home'"
				:initials="initials"
				@new="newRequestOpen = true"
				@avatar="phoneSheet = 'me'"
			/>
			<main id="main" tabindex="-1" class="min-h-0 flex-1 overflow-y-auto focus:outline-none">
				<RouterView :key="route.path" />
			</main>
			<MPhoneTabBar :active="phoneTab" @me="phoneSheet = 'me'" />
			<MBottomSheet :open="phoneSheet === 'me'" :title="who" @update:open="phoneSheet = $event ? 'me' : null">
				<div class="flex flex-col">
					<RouterLink to="/app/settings/preferences" class="flex h-touch items-center gap-2 px-2 text-body"
						>Preferences</RouterLink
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
		<MNewRequestPanel v-model:open="newRequestOpen" :project-team="can('projects', 'create')" />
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
