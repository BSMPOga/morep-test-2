<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { MBanner, MButton, MCard, MEmptyState, MField, MSelect } from "../../components/morep";
import { apiRequest } from "../../api/client";
import { can } from "../../modules/access/access";
import { toFailure, type Failure } from "../../layouts/states";
import type { PermissionGrant } from "../../shared";
import { listRoles, type RoleRow } from "../../pages/users/users.api";
import PermissionGrid from "./PermissionGrid.vue";

// Role Permissions Manager: pick a role and set what it can do in each module.
const roles = ref<RoleRow[]>([]);
const roleId = ref("");
const grants = ref<PermissionGrant[]>([]);
const loading = ref(true);
const busy = ref(false);
const failure = ref<Failure | null>(null);
const done = ref<string | null>(null);
const role = computed(() => roles.value.find((candidate) => candidate.id === roleId.value));
const locked = computed(() => role.value?.isSystem ?? false);
const canSave = computed(() => Boolean(role.value) && !locked.value && can("core", "write"));
const options = computed(() =>
	roles.value.map((candidate) => ({ value: candidate.id, label: candidate.name })),
);

watch(role, (value) => {
	grants.value = value ? value.grants.map((grant) => ({ ...grant, actions: [...grant.actions] })) : [];
	done.value = null;
});

async function load() {
	loading.value = true;
	failure.value = null;
	try {
		roles.value = await listRoles();
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
async function save() {
	busy.value = true;
	failure.value = null;
	try {
		await apiRequest(`/roles/${roleId.value}/permissions`, {
			auth: true,
			method: "PUT",
			body: { grants: grants.value },
		});
		await load();
		done.value = "Permissions saved.";
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		busy.value = false;
	}
}
onMounted(load);
</script>

<template>
	<JobPage
		title="Role permissions"
		status-line="Pick a role, then tick what it may do in each module"
		:state="failure ? failure.state : loading ? 'loading' : 'default'"
		:failure="failure"
		@retry="load"
	>
		<template #actions>
			<MButton v-if="canSave" variant="primary" :loading="busy" @click="save">Save</MButton>
		</template>
		<MBanner v-if="done" type="success" :message="done" />
		<MCard title="Role">
			<MField v-slot="f" label="Role" class="max-w-sm">
				<MSelect v-model="roleId" :id="f.id" :options="options" placeholder="Choose a role" />
			</MField>
		</MCard>
		<MEmptyState v-if="!role" title="Choose a role" reason="Its permissions appear here." />
		<MCard v-else title="Permissions">
			<MBanner v-if="locked" type="info" message="A system role's permissions are fixed." />
			<PermissionGrid v-model="grants" :disabled="!canSave" />
		</MCard>
	</JobPage>
</template>
