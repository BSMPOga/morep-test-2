<script setup lang="ts">
import JobPage from "../../layouts/JobPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import { ACCOUNTS_REPORTS } from "../../modules/accounts/reports";

const statements = ACCOUNTS_REPORTS.filter((report) =>
	["profit-and-loss", "balance-sheet", "trial-balance"].includes(report.key),
);
</script>

<template>
	<JobPage title="Financial statements" status-line="Run a live statement using the current report filters.">
		<MCard v-for="statement in statements" :key="statement.key" :title="statement.title">
			<div class="flex flex-wrap items-center justify-between gap-4">
				<p class="text-body text-muted">{{ statement.title }} report</p>
				<MButton variant="primary" :to="`/app/reports/${statement.slug}`">Open report</MButton>
			</div>
		</MCard>
	</JobPage>
</template>
