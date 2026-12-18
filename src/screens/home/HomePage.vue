<script setup lang="ts">
import { computed, ref, watch } from "vue";
import MButton from "../../components/morep/MButton.vue";
import MMetricTile from "../../components/morep/MMetricTile.vue";
import MInboxCard from "../../components/morep/MInboxCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MBanner from "../../components/morep/MBanner.vue";
import MCard from "../../components/morep/MCard.vue";
import MEmptyState from "../../components/morep/MEmptyState.vue";
import MSkeleton from "../../components/morep/MSkeleton.vue";
import { HOMES, greeting, type HomeTile } from "./homes";
import { firstName, loaded, persona } from "../../shell/me";
import { can } from "../../modules/access/access";
import { moduleOfPath } from "../../shell/nav";
import { useShellMode } from "../../shell/breakpoint";
import { formatDate, formatDateTime, formatNumber, formatTime, inCurrency } from "../../shared/format";
import type { Resource } from "../../shared";
import { pageDocuments } from "../../modules/documents/documents.api";
import { toFailure } from "../../layouts/states";
import { loadWaiting, type WaitingItem } from "./waiting";
import { isSendBack } from "../../modules/documents/documents.api";
import { bell, notificationLink, refreshBell } from "../../modules/notifications/notifications.api";

const mode = useShellMode();
const home = computed(() => inCurrency(HOMES[persona.value.home] ?? HOMES["HOME.3"]!));
const today = new Date();
const dateLine = computed(
	() => today.toLocaleDateString("en-CA", { weekday: "long" }) + " " + formatDate(today),
);
const phoneDateLine = computed(
	() => today.toLocaleDateString("en-CA", { weekday: "short" }) + " " + formatDate(today),
);
const greetingName = computed(() =>
	persona.value.key === "raj" ? (loaded.value ? "Raj Patel" : persona.value.name) : firstName.value,
);
function openNewRequest() {
	window.dispatchEvent(new CustomEvent("morep:new-request"));
}

const live = ref<Record<string, { value: string; refresh: string } | "error">>({});
const loading = ref(false);
async function loadLive() {
	loading.value = true;
	const tiles = home.value.tiles.filter((tile) => tile.live);
	await Promise.all(
		tiles.map(async (tile) => {
			try {
				const source = tile.live;
				const total =
					"count" in source
						? await source.count()
						: (await pageDocuments(source.doctype, { limit: 1, docstatus: source.docstatus })).total;
				live.value[tile.label] = {
					value: formatNumber(String(total), 0),
					refresh: `Updated ${formatTime(new Date())}`,
				};
			} catch {
				live.value[tile.label] = "error";
			}
		}),
	);
	loading.value = false;
}
watch(home, () => void loadLive(), { immediate: true });

// Real work waiting on this person: workflow approvals with their own actions, and drafts to submit.
const realWaiting = ref<WaitingItem[]>([]);
const waitingLoaded = ref(false);
const acting = ref("");
const actionError = ref("");
async function refreshWaiting() {
	try {
		realWaiting.value = await loadWaiting();
	} catch {
		realWaiting.value = [];
	} finally {
		waitingLoaded.value = true;
	}
}
async function act(item: WaitingItem, action: WaitingItem["actions"][number]) {
	acting.value = item.key;
	actionError.value = "";
	try {
		await action.run();
		await Promise.all([refreshWaiting(), refreshBell()]);
	} catch (cause) {
		actionError.value = `${item.kind}: ${toFailure(cause).message}`;
	} finally {
		acting.value = "";
	}
}
void refreshWaiting();

const visibleTiles = computed(() => {
	return home.value.tiles.filter((tile) => canOpen(tile.to, tile.resource));
});
function canOpen(path: string, explicitResource?: Resource) {
	if (explicitResource) return can(explicitResource, "read");
	const resources = moduleOfPath(path)?.resources;
	return (
		resources === undefined || resources === "any" || resources.some((resource) => can(resource, "read"))
	);
}
function tileProps(tile: HomeTile) {
	const value = live.value[tile.label];
	if (value === "error") return { value: "—", change: "Could not load", refresh: "" };
	return value
		? { value: value.value, refresh: value.refresh, change: undefined }
		: { value: undefined, refresh: undefined, change: undefined, loading: true };
}

const phone = computed(() => mode.value === "phone");
const tablet = computed(() => mode.value === "tablet");
const showInboxButton = computed(
	() =>
		!phone.value &&
		!tablet.value &&
		persona.value.home !== "HOME.9" &&
		persona.value.home !== "HOME.10" &&
		persona.value.home !== "HOME.11" &&
		persona.value.home !== "HOME.12" &&
		persona.value.home !== "HOME.13" &&
		persona.value.home !== "HOME.14",
);
const showNewRequest = computed(() => persona.value.key !== "grace");
const failedCards = computed(() =>
	visibleTiles.value.filter((tile) => live.value[tile.label] === "error").map((tile) => tile.label),
);
// On phones and tablets the list shows its first few items; Approvals has the rest.
const shownWaiting = computed(() =>
	phone.value || tablet.value ? realWaiting.value.slice(0, 3) : realWaiting.value,
);
const recentNotifications = computed(() => bell.value.rows.slice(0, 5));
const offline = computed(() => typeof navigator !== "undefined" && !navigator.onLine);
</script>

<template>
	<div class="flex w-full flex-col gap-4 p-4 md:p-8" :aria-busy="!loaded || undefined">
		<header v-if="!phone" class="flex flex-wrap items-center gap-4">
			<div class="flex min-w-0 flex-1 items-baseline gap-4 max-md:flex-col max-md:items-start max-md:gap-1">
				<h1 class="text-display text-ink">{{ greeting() }}, {{ greetingName }}</h1>
				<p class="shrink-0 text-body text-muted">{{ dateLine }}</p>
			</div>
			<div v-if="!tablet" class="flex shrink-0 items-center gap-4">
				<MButton v-if="showNewRequest" variant="secondary" icon="plus" @click="openNewRequest"
					>New request</MButton
				>
				<MButton v-if="showInboxButton" variant="primary" :to="home.primary.to">Open inbox</MButton>
			</div>
			<MButton v-else variant="primary" :to="home.primary.to" block>
				{{ home.primary.label }}
			</MButton>
		</header>

		<template v-else>
			<div class="flex flex-col gap-1">
				<h1 class="text-heading text-ink">{{ greeting() }}, {{ greetingName }}</h1>
				<p class="text-caption text-muted">{{ phoneDateLine }}</p>
			</div>
		</template>

		<MBanner v-if="offline" type="warning">
			You are offline. Figures may be out of date; actions may not be available until you reconnect.
		</MBanner>
		<MBanner v-if="failedCards.length" type="blocked">
			Could not load {{ failedCards.join(", ") }}. Retry the request.
			<template #actions><MButton @click="loadLive">Retry</MButton></template>
		</MBanner>

		<section
			v-if="loading && !visibleTiles.length"
			aria-label="Loading"
			class="flex flex-col gap-2 rounded-md border border-line bg-surface-0 p-4"
		>
			<p class="text-label text-muted">Loading your figures…</p>
			<MSkeleton class="h-9 w-full" />
			<MSkeleton class="h-5 w-full" />
			<MSkeleton class="h-9 w-full" />
			<MSkeleton class="h-5 w-full" />
			<MSkeleton class="h-9 w-full" />
			<MSkeleton class="h-5 w-full" />
		</section>

		<section
			v-else-if="visibleTiles.length"
			aria-label="Figures"
			class="grid gap-4"
			:class="
				visibleTiles.length === 1
					? 'grid-cols-1'
					: visibleTiles.length === 2 || tablet
						? 'grid-cols-2 max-md:grid-cols-1'
						: 'grid-cols-3 max-md:grid-cols-1'
			"
		>
			<MMetricTile
				v-for="tile in visibleTiles"
				:key="tile.label"
				:label="tile.label"
				:definition="tile.definition"
				:to="tile.to"
				link-label="Open documents"
				v-bind="tileProps(tile)"
			/>
		</section>

		<section aria-labelledby="waiting-title" class="flex flex-col gap-4">
			<div class="flex items-center gap-4">
				<h2 id="waiting-title" class="min-w-0 flex-1 text-heading text-ink">Waiting on you</h2>
				<MButton
					v-if="realWaiting.length > shownWaiting.length"
					variant="tertiary"
					to="/app/home/workflow-approvals"
					>See all {{ realWaiting.length }}</MButton
				>
			</div>
			<MBanner v-if="actionError" type="blocked" :message="actionError" />
			<MSkeleton v-if="!waitingLoaded" class="h-32 w-full rounded-md" />
			<MEmptyState
				v-else-if="!realWaiting.length"
				title="Nothing waiting on you"
				reason="Approvals and drafts that need you appear here."
			/>
			<MInboxCard
				v-for="item in shownWaiting"
				:key="item.key"
				:kind="item.kind"
				:amount="item.amount"
				:title="item.title"
				:meta="item.meta"
			>
				<template v-if="item.overdue" #flags>
					<MStatusChip label="Overdue" tone="danger" />
				</template>
				<template #actions>
					<MButton
						v-for="(action, index) in item.actions"
						:key="action.label"
						:variant="isSendBack(action.label) ? 'secondary' : index === 0 ? 'primary' : 'secondary'"
						:size="phone ? 'touch' : 'md'"
						:loading="acting === item.key && index === 0"
						:disabled="Boolean(acting) || offline"
						@click="act(item, action)"
					>
						{{ action.label }}
					</MButton>
					<MButton variant="tertiary" :size="phone ? 'touch' : 'md'" :to="item.to">Open</MButton>
				</template>
			</MInboxCard>
		</section>

		<MCard v-if="recentNotifications.length" title="Recent notifications">
			<ul class="flex flex-col divide-y divide-line">
				<li v-for="row in recentNotifications" :key="row.id">
					<RouterLink
						:to="notificationLink(row)"
						class="flex min-h-touch flex-col justify-center gap-1 py-2 hover:underline"
					>
						<span class="text-label" :class="row.read ? 'text-muted' : 'text-ink'">{{ row.subject }}</span>
						<span class="text-caption text-muted"
							>{{ row.documentType }} {{ row.documentName }} · {{ formatDateTime(row.createdAt) }}</span
						>
					</RouterLink>
				</li>
			</ul>
		</MCard>

		<section v-if="phone" class="mt-auto flex flex-col border-t border-line bg-surface-0 p-2">
			<MButton variant="primary" size="touch" block :to="home.primary.to">{{ home.primary.label }}</MButton>
		</section>
	</div>
</template>
