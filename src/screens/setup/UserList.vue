<script setup lang="ts">
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MButton, MCard, MStatusChip, MTable } from "../../components/morep";
import type { TableColumn } from "../../components/morep/MTable.vue";
import { can } from "../../modules/access/access";
import { useLoad } from "../../layouts/states";
import { formatDate } from "../../shared/format";
import { pageUsers, type UserRow } from "../../pages/users/users.api";

// Everyone who can sign in, with their roles; a row opens the person.
const { data, state, failure, reload } = useLoad(async () => (await pageUsers({ limit: 500 })).rows);
const rows = computed(() => data.value ?? []);
const router = useRouter();
const open = (row: UserRow) => router.push(`/app/settings/users/${row.id}`);
onMounted(reload);
const columns: TableColumn<UserRow>[] = [
	{ key: "fullName", label: "Name" },
	{ key: "email", label: "Email" },
	{ key: "roles", label: "Roles", value: (row) => row.roles.map((role) => role.name).join(", ") || "—" },
	{ key: "verified", label: "Status", width: "w-44" },
	{ key: "createdAt", label: "Added", width: "w-32", value: (row) => formatDate(row.createdAt) },
];
</script>

<template>
	<JobPage
		title="Users"
		status-line="People who can sign in"
		:state="state"
		:failure="failure"
		@retry="reload"
	>
		<template #actions>
			<MButton v-if="can('core', 'create')" variant="primary" to="/app/settings/users/new"
				>Add a user</MButton
			>
		</template>
		<MCard title="Users">
			<MTable :columns="columns" :rows="rows" row-key="id" caption="Users" @row-click="open">
				<template #cell-verified="{ row }">
					<MStatusChip
						:tone="row.verified ? 'success' : 'warning'"
						:label="row.verified ? 'Active' : 'Awaiting verification'"
					/>
				</template>
			</MTable>
		</MCard>
	</JobPage>
</template>
