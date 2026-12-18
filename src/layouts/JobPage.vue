<script setup lang="ts">
import { computed, watch } from "vue";
import MPageHeader from "../components/morep/MPageHeader.vue";
import MBanner from "../components/morep/MBanner.vue";
import MSkeleton from "../components/morep/MSkeleton.vue";
import MStateView from "../components/morep/MStateView.vue";
import MErrorWithReference from "../components/morep/MErrorWithReference.vue";
import type { ChainNode } from "../components/morep/MDocumentChain.vue";
import { showFieldsToFix, type Failure, type ScreenState } from "./states";

// PT-01 Job screen anatomy: title + status chip, ONE Primary top right with secondaries to its left (D-11),
// document chain (PT-11), status line "status · who · date" (D-12), then a main column and a side column (360).
// States: loading skeleton (PT-09), blocked banner (PT-03), validation summary (PT-04), waiting (PT-05),
// success (PT-06, use NextStepBar), offline queued (PT-07), system error with reference (PT-19), denied, not available.
const props = defineProps<{
	title: string;
	statusLine?: string;
	subtitle?: string;
	chain?: ChainNode[];
	state?: ScreenState;
	failure?: Failure | null;
	waitingOn?: string;
	unavailableWhat?: string;
}>();
defineEmits<{ retry: [] }>();
const st = computed<ScreenState>(() => props.state ?? "default");
// A refused save or submit takes the user to the first field to fix.
watch(
	() => props.failure,
	(failure) => {
		if (failure?.state === "validation") void showFieldsToFix();
	},
);
const whole = computed(
	() =>
		["denied", "unavailable", "loading"].includes(st.value) ||
		(st.value === "error" && !props.failure?.message),
);
</script>

<template>
	<div
		class="mx-auto flex min-h-full w-full max-w-content flex-col gap-4 p-4 md:p-8"
		:data-state="st"
		:aria-busy="st === 'loading' || undefined"
	>
		<MPageHeader :title="title" :status-line="statusLine" :subtitle="subtitle" :chain="chain">
			<template #status><slot name="status" /></template>
			<template #actions><slot name="actions" /></template>
		</MPageHeader>

		<MBanner
			v-if="st === 'blocked' && failure"
			type="blocked"
			:message="failure.message"
			:reference="failure.reference"
			><template #actions><slot name="blocked-actions" /></template
		></MBanner>
		<MBanner
			v-else-if="st === 'validation'"
			type="warning"
			:message="failure?.message ?? 'Check the highlighted fields.'"
		>
			<template v-if="failure?.details?.length" #details>
				<ul class="list-disc pl-5 text-body-list text-ink" data-errors>
					<li v-for="line in failure.details" :key="line">{{ line }}</li>
				</ul>
			</template>
		</MBanner>
		<MBanner
			v-else-if="st === 'waiting'"
			type="info"
			:message="`Waiting on ${waitingOn ?? 'someone else'}. You can leave this screen; it updates when they act.`"
		/>
		<MBanner
			v-else-if="st === 'offline'"
			type="info"
			message="You are offline. Your changes are queued and send when you are back online."
		/>
		<MErrorWithReference
			v-else-if="st === 'error' && failure"
			:message="failure.message"
			:reference="failure.reference"
			saved="Nothing was lost."
			@retry="$emit('retry')"
		/>
		<slot name="banner" />

		<MStateView v-if="st === 'denied'" state="denied" :denied-what="title" />
		<MStateView
			v-else-if="st === 'unavailable'"
			state="unavailable"
			:unavailable-what="unavailableWhat ?? title"
		/>
		<div v-else-if="st === 'loading'" class="flex flex-col gap-4 lg:flex-row" data-skeleton>
			<div class="flex min-w-0 flex-1 flex-col gap-4">
				<MSkeleton class="h-48 w-full rounded-md" />
				<MSkeleton class="h-32 w-full rounded-md" />
			</div>
			<MSkeleton class="h-48 w-full rounded-md lg:w-side" />
		</div>
		<div v-if="!whole" class="flex flex-col gap-4 lg:flex-row lg:items-start">
			<div class="flex min-w-0 flex-1 flex-col gap-4"><slot /></div>
			<aside v-if="$slots.side" class="flex w-full shrink-0 flex-col gap-4 lg:w-side">
				<slot name="side" />
			</aside>
		</div>
		<!-- On phone the footer (the screen's primary, full width) stays pinned above the tab bar (D-11, PHONE.*). -->
		<div
			v-if="$slots.footer"
			class="sticky bottom-0 -mx-4 -mb-4 mt-auto border-t border-line bg-surface-0 p-4 md:static md:m-0 md:border-0 md:bg-transparent md:p-0"
			data-footer
		>
			<slot name="footer" />
		</div>
	</div>
</template>
