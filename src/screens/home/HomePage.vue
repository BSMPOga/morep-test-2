<script setup lang="ts">
import { computed, ref, watch } from "vue";
import MButton from "../../components/morep/MButton.vue";
import MMetricTile from "../../components/morep/MMetricTile.vue";
import MInboxCard from "../../components/morep/MInboxCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MBanner from "../../components/morep/MBanner.vue";
import MCard from "../../components/morep/MCard.vue";
import MIcon from "../../components/morep/MIcon.vue";
import MSkeleton from "../../components/morep/MSkeleton.vue";
import { HOMES, greeting, type HomeTile, type HomeToday, type HomeWaiting } from "./homes";
import { firstName, loaded, persona } from "../../shell/me";
import { can } from "../../modules/access/access";
import { moduleOfPath } from "../../shell/nav";
import { useShellMode } from "../../shell/breakpoint";
import { flags } from "../../shared/flags";
import { formatDate, formatNumber, formatTime, inCurrency } from "../../shared/format";
import type { Resource } from "../../shared";
import { pageDocuments } from "../../modules/documents/documents.api";
import { toFailure } from "../../layouts/states";
import { loadWaiting, type WaitingItem } from "./waiting";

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

// Real work waiting on this person; the design's sample cards (actions disabled) only when there is none.
const realWaiting = ref<WaitingItem[]>([]);
const acting = ref("");
const actionError = ref("");
async function refreshWaiting() {
	try {
		realWaiting.value = await loadWaiting();
	} catch {
		realWaiting.value = [];
	}
}
async function act(item: WaitingItem, action: WaitingItem["actions"][number]) {
	acting.value = item.key;
	actionError.value = "";
	try {
		await action.run();
		await refreshWaiting();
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
function canReadWaitingMoney(item: HomeWaiting) {
	if (!/CA\$|US\$|NGN/.test(`${item.amount ?? ""} ${item.budget ?? ""}`)) return true;
	return Boolean(item.resource && can(item.resource, "read"));
}
const visibleToday = computed(() =>
	(home.value.today ?? []).filter(
		(item) => !/CA\$|US\$|NGN/.test(item.text) || Boolean(item.resource && can(item.resource, "read")),
	),
);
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
const offline = computed(() => typeof navigator !== "undefined" && !navigator.onLine);

function todayTone(state?: string): "neutral" | "info" | "success" | "warning" | "danger" | "waiting" {
	if (!state) return "neutral";
	if (["Over", "Blocked", "Open"].includes(state)) return "danger";
	if (["Due", "Above 10%", "Needed"].includes(state)) return "warning";
	if (["Approved", "Cleared"].includes(state)) return "success";
	if (["Waiting on you", "Waiting on Claire"].includes(state)) return "waiting";
	return "info";
}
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

		<MCard v-if="(tablet || phone) && home.today" :title="phone ? 'Today' : 'My work today'">
			<ul class="flex flex-col gap-2">
				<li v-for="item in visibleToday" :key="item.text" class="flex min-h-touch items-center gap-2">
					<MIcon v-if="item.icon" :name="item.icon" :size="20" class="text-muted" />
					<span class="min-w-0 flex-1 text-label text-ink">{{ item.text }}</span>
					<MStatusChip v-if="item.state" :label="item.state" :tone="todayTone(item.state)" />
				</li>
			</ul>
		</MCard>

		<section
			v-if="!phone && !tablet && (realWaiting.length || home.waiting.length)"
			aria-labelledby="waiting-title"
			class="flex flex-col gap-4"
		>
			<h2 id="waiting-title" class="text-heading text-ink">Waiting on you</h2>
			<div class="grid gap-4" :class="persona.key === 'marc' ? 'grid-cols-[688px_360px]' : 'grid-cols-1'">
				<div class="flex min-w-0 flex-col gap-2">
					<!-- <p class="text-caption text-muted">
						Sample items. Approval actions are unavailable until the workflow is supported.
					</p> -->
					<MBanner v-if="actionError" type="blocked" :message="actionError" />
					<MInboxCard
						v-for="item in realWaiting"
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
								:variant="index === 0 ? 'primary' : 'tertiary'"
								:loading="acting === item.key && index === 0"
								:disabled="Boolean(acting)"
								@click="act(item, action)"
							>
								{{ action.label }}
							</MButton>
							<MButton variant="tertiary" :to="item.to">Open</MButton>
						</template>
					</MInboxCard>
					<MInboxCard
						v-for="item in realWaiting.length ? [] : home.waiting"
						:key="item.kind"
						:kind="item.kind"
						:amount="canReadWaitingMoney(item) ? item.amount : undefined"
						:title="item.title"
						:meta="item.meta"
						:budget="canReadWaitingMoney(item) ? item.budget : undefined"
					>
						<template v-if="item.flag" #flags>
							<MStatusChip :label="item.flag" :tone="item.flagTone ?? 'info'" />
						</template>
						<template #actions>
							<MButton
								v-for="(action, index) in item.actions"
								:key="action"
								:variant="index === 0 ? 'secondary' : 'tertiary'"
								disabled
							>
								{{ action }}
							</MButton>
							<MButton variant="tertiary" disabled>{{ item.open }}</MButton>
						</template>
					</MInboxCard>
				</div>
				<MCard v-if="persona.key === 'marc' && !realWaiting.length" title="Why this home looks like this">
					<p class="text-body text-ink">
						Marc sees no amounts: System Manager has no read on money DocTypes (separation of duties).
					</p>
				</MCard>
			</div>
		</section>

		<section v-if="phone" class="mt-auto flex flex-col border-t border-line bg-surface-0 p-2">
			<MButton variant="primary" size="touch" block :to="home.primary.to">{{ home.primary.label }}</MButton>
		</section>
	</div>
</template>
