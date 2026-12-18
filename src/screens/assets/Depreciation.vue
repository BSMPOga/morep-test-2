<script setup lang="ts">
import { computed, ref } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { MBanner, MButton, MCard, MDateInput, MField, MStatusChip } from "../../components/morep";
import { formatDate, statusLine } from "../../shared/format";
import { can } from "../../modules/access/access";
import { me } from "../../shell/me";
import { useAction } from "../../layouts/states";
import { postDepreciation, type DepreciationResult } from "./assets.api";
import { isoToday, monthName } from "./assets";

// FA.1.3 Post depreciation: every depreciation row due up to a date is posted as a Depreciation Entry (Dr
// Depreciation expense / Cr Accumulated depreciation, by cost centre). The API runs the same job every hour.
const date = ref(isoToday());
const result = ref<DepreciationResult | null>(null);
const doneAt = ref<string | null>(null);
const post = useAction(() => postDepreciation(date.value));

async function run() {
	const outcome = await post.run();
	if (outcome) {
		result.value = outcome;
		doneAt.value = new Date().toISOString();
	}
}

const title = computed(() => `${monthName(date.value)} depreciation`);
const done = computed(() => result.value !== null);
const line = computed(() =>
	done.value
		? statusLine("Done", me.value?.name, doneAt.value)
		: statusLine("Not posted yet", me.value?.name),
);
const message = computed(() => {
	const r = result.value;
	if (!r) return "";
	if (r.posted === 0 && r.failed.length === 0)
		return "Nothing was due: every depreciation entry up to this date is already posted.";
	const entries = `${r.posted} depreciation ${r.posted === 1 ? "entry" : "entries"} posted up to ${formatDate(date.value)}`;
	return `${entries} (Dr Depreciation expense / Cr Accumulated depreciation, by cost centre).`;
});
</script>

<template>
	<JobPage
		:title="title"
		:status-line="line"
		:state="post.failure.value?.state"
		:failure="post.failure.value"
		@retry="run"
	>
		<template #status>
			<MStatusChip v-if="done" tone="success" label="Done" />
			<MStatusChip v-else tone="neutral" label="Not posted yet" />
		</template>
		<template #actions>
			<MButton v-if="done" variant="primary" to="/app/assets">Back to assets</MButton>
			<MButton
				v-else
				variant="primary"
				:disabled="post.pending.value || !can('assets', 'submit')"
				@click="run"
				>Post depreciation</MButton
			>
		</template>
		<MBanner v-if="done" type="success" :message="message" />
		<template v-if="result?.failed.length">
			<MBanner
				v-for="f in result.failed"
				:key="f.asset"
				type="blocked"
				:message="`${f.asset}: ${f.message}`"
			/>
		</template>
		<MCard v-if="!done" title="Post up to">
			<div class="max-w-sm">
				<MField required v-slot="f" label="Date" :error="post.fieldError('date')">
					<MDateInput
						v-model="date"
						:max="isoToday()"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</div>
			<p class="text-body text-muted">
				Every depreciation row due on or before this date is posted. Assets that are out of order or in
				maintenance are skipped.
			</p>
		</MCard>
	</JobPage>
</template>
