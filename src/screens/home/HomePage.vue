<script setup lang="ts">
import { computed, ref, watch } from "vue";
import MButton from "../../components/morep/MButton.vue";
import MMetricTile from "../../components/morep/MMetricTile.vue";
import MInboxCard from "../../components/morep/MInboxCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MStateView from "../../components/morep/MStateView.vue";
import MCard from "../../components/morep/MCard.vue";
import MIcon from "../../components/morep/MIcon.vue";
import { HOMES, greeting, type HomeTile } from "./homes";
import { company, firstName, loaded, persona } from "../../shell/me";
import { useShellMode } from "../../shell/breakpoint";
import { flags } from "../../shared/flags";
import { formatDate, formatNumber, formatTime } from "../../shared/format";
import { pageDocuments } from "../../modules/documents/documents.api";

// HOME.1–14 (Figma page 06): the persona's home. Greeting, one Primary (top right), metric tiles (PT-18) and
// what waits on the person. Live figures come from the API; the rest show only with the homeSampleTiles flag.
const mode = useShellMode();
const home = computed(() => HOMES[persona.value.home] ?? HOMES["HOME.3"]!);
const today = new Date();
const dateLine = computed(() =>
	[today.toLocaleDateString("en-CA", { weekday: "long" }) + " " + formatDate(today), company.value?.name]
		.filter(Boolean)
		.join(" · "),
);

const live = ref<Record<string, { value: string; refresh: string } | "error">>({});
const loading = ref(false);
async function loadLive() {
	loading.value = true;
	const tiles = home.value.tiles.filter((t) => t.live);
	await Promise.all(
		tiles.map(async (tile) => {
			try {
				const page = await pageDocuments(tile.live!.doctype, { limit: 1, docstatus: tile.live!.docstatus });
				live.value[tile.label] = {
					value: formatNumber(String(page.total), 0),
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

const tiles = computed(() => home.value.tiles.filter((tile) => tile.live || flags.homeSampleTiles));
function tileProps(tile: HomeTile) {
	if (tile.live) {
		const v = live.value[tile.label];
		if (v === "error") return { value: "—", change: "Could not load", refresh: "" };
		return { value: v?.value, refresh: v?.refresh, change: undefined };
	}
	return tile.sample;
}
const phone = computed(() => mode.value === "phone");
</script>

<template>
	<div class="mx-auto flex w-full max-w-content flex-col gap-4 p-4 md:p-8" :aria-busy="!loaded || undefined">
		<header class="flex flex-wrap items-start gap-4">
			<div class="flex min-w-0 flex-1 flex-col gap-1">
				<h1 class="text-title text-ink">{{ greeting() }}, {{ firstName }}</h1>
				<p class="text-label text-muted">{{ dateLine }}</p>
			</div>
			<MButton v-if="!phone" variant="primary" :to="home.primary.to">{{ home.primary.label }}</MButton>
		</header>

		<section
			v-if="tiles.length"
			aria-label="Figures"
			class="grid gap-4"
			:class="phone ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'"
		>
			<MMetricTile
				v-for="tile in tiles"
				:key="tile.label"
				:label="tile.label"
				:definition="tile.definition"
				:to="tile.to"
				link-label="Open documents"
				:loading="!!tile.live && loading && !live[tile.label]"
				v-bind="tileProps(tile)"
			/>
		</section>

		<MCard v-if="home.today && (flags.homeSampleTiles || phone)" title="Today">
			<ul v-if="flags.homeSampleTiles" class="flex flex-col gap-2">
				<li
					v-for="item in home.today"
					:key="item.text"
					class="flex min-h-touch items-center gap-2 text-body text-ink"
				>
					<MIcon v-if="item.icon" :name="item.icon" :size="20" class="text-muted" />
					<span class="min-w-0 flex-1">{{ item.text }}</span>
					<MStatusChip
						v-if="item.state"
						:label="item.state"
						:tone="
							item.state === 'Blocked' || item.state === 'Over'
								? 'danger'
								: item.state.startsWith('Waiting')
									? 'waiting'
									: 'info'
						"
					/>
				</li>
			</ul>
			<MStateView v-else state="unavailable" unavailable-what="Today's list" />
		</MCard>
		<MButton v-if="phone" variant="primary" :to="home.primary.to" size="touch" block>{{
			home.primary.label
		}}</MButton>

		<section v-if="!phone && home.waiting.length" aria-labelledby="waiting-title" class="flex flex-col gap-4">
			<h2 id="waiting-title" class="text-heading text-ink">Waiting on you</h2>
			<template v-if="flags.inbox">
				<MInboxCard
					v-for="item in home.waiting"
					:key="item.kind"
					:kind="item.kind"
					:amount="item.amount"
					:title="item.title"
					:meta="item.meta"
				>
					<template v-if="item.flag" #flags><MStatusChip :label="item.flag" tone="warning" /></template>
					<template #actions>
						<MButton v-for="action in item.actions" :key="action" variant="secondary">{{ action }}</MButton>
						<MButton variant="tertiary">Ask a question</MButton>
						<MButton variant="tertiary" to="/app/home/approvals">{{ item.open }}</MButton>
					</template>
				</MInboxCard>
			</template>
			<MStateView v-else state="unavailable" unavailable-what="The approvals inbox" />
		</section>
	</div>
</template>
