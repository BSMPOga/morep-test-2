<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MCard, MStatusChip, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { can } from "../../modules/access/access";
import { useLoad } from "../../layouts/states";
import { listRoles, type RoleRow } from "../../pages/users/users.api";

// The roles people can hold and how many modules each one opens; a row opens the role's permissions.
const { data, state, failure, reload } = useLoad(listRoles);
const rows = computed(() => data.value ?? []);
const router = useRouter();
const open = (row: RoleRow) => router.push(`/app/settings/roles/${row.id}`);
onMounted(reload);
const columns: TableColumn<RoleRow>[] = [
	{ key: "name", label: "Role" },
	{
		key: "grants",
		label: "Modules",
		kind: "number",
		width: "w-28",
		value: (row) => String(row.grants.length),
	},
	{ key: "isSystem", label: "Type", width: "w-32" },
];
</script>

<template>
	<JobPage
		title="Roles"
		status-line="What each role may do"
		:state="state"
		:failure="failure"
		@retry="reload"
	>
		<template #actions>
			<MButton variant="secondary" to="/app/settings/role-permissions">Role permissions</MButton>
			<MButton v-if="can('core', 'create')" variant="primary" to="/app/settings/roles/new"
				>Define a role</MButton
			>
		</template>
		<MCard title="Roles">
			<MTable :columns="columns" :rows="rows" row-key="id" caption="Roles" @row-click="open">
				<template #cell-isSystem="{ row }">
					<MStatusChip
						:tone="row.isSystem ? 'info' : 'neutral'"
						:label="row.isSystem ? 'System' : 'Custom'"
					/>
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
