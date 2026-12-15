<script setup lang="ts">
import { computed } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { flags } from "../../shared/flags";
import { SETTINGS_AREAS, settingsCount, type SettingsArea } from "./module-settings";

// SET.4.2 Module settings: where each of ERPNext's single-record settings pages lives, by area. The list is
// fixed. The Owner column (CAP-13, CAP-30, CAP-50) shows only with the settingsOwners flag: the API has no
// settings owners.
const columns = computed<TableColumn<SettingsArea>[]>(() => [
	{ key: "area", label: "Area", width: "w-48" },
	{ key: "settings", label: "Settings", value: (row) => row.settings.join(", ") },
	...(flags.settingsOwners ? [{ key: "owner", label: "Owner", width: "w-48" }] : []),
]);
</script>

<template>
	<JobPage title="Settings" subtitle="Each ERPNext settings page (single DocType) has one home here">
		<template #status>
			<MStatusChip tone="info" :label="`${settingsCount()} settings pages`" />
		</template>
		<template #actions>
			<MButton variant="primary" to="/app/settings/company">Open company setup</MButton>
		</template>
		<MCard title="Settings pages">
			<MTable :columns="columns" :rows="SETTINGS_AREAS" row-key="area" caption="Settings pages" />
		</MCard>
	</JobPage>
</template>
