<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MBanner, MButton, MCard, MField, MInput, MStatusChip } from "../../components/morep";
import { apiRequest } from "../../api/client";
import { can } from "../../modules/access/access";
import { toFailure, type Failure } from "../../layouts/states";
import type { PermissionGrant } from "../../shared";
import { getRole, type RoleRow } from "../../pages/users/users.api";
import PermissionGrid from "./PermissionGrid.vue";

// A new role (name and permissions), or an existing role's permissions. System roles are shown but cannot change.
const route = useRoute();
const router = useRouter();
const id = computed(() => (route.params.id as string | undefined) || undefined);
const role = ref<RoleRow | null>(null);
const name = ref("");
const grants = ref<PermissionGrant[]>([]);
const loading = ref(false);
const busy = ref(false);
const failure = ref<Failure | null>(null);
const done = ref<string | null>(route.query.created ? "Role created." : null);
const locked = computed(() => role.value?.isSystem ?? false);
const canSave = computed(() => !locked.value && (id.value ? can("core", "write") : can("core", "create")));

async function load() {
	if (!id.value) return;
	loading.value = true;
	failure.value = null;
	try {
		role.value = await getRole(id.value);
		name.value = role.value.name;
		grants.value = role.value.grants;
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}

async function save() {
	if (!name.value.trim()) {
		failure.value = { state: "validation", message: "Add the role's name.", fieldErrors: [] };
		return;
	}
	busy.value = true;
	failure.value = null;
	done.value = null;
	try {
		if (id.value) {
			await apiRequest(`/roles/${id.value}/permissions`, {
				auth: true,
				method: "PUT",
				body: { grants: grants.value },
			});
			done.value = "Permissions saved.";
		} else {
			const created = await apiRequest<{ id: string }>("/roles", {
				auth: true,
				body: { name: name.value, grants: grants.value },
			});
			await router.push({ path: `/app/settings/roles/${created.id}`, query: { created: "1" } });
			await load();
		}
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
		:title="id ? name || 'Role' : 'Define a role'"
		:state="failure ? failure.state : loading ? 'loading' : 'default'"
		:failure="failure"
		@retry="load"
	>
		<template #status>
			<MStatusChip v-if="locked" tone="info" label="System" />
		</template>
		<template #actions>
			<MButton variant="secondary" to="/app/settings/roles">Back to roles</MButton>
			<MButton v-if="canSave" variant="primary" :loading="busy" @click="save">Save</MButton>
		</template>
		<MBanner v-if="done" type="success" :message="done" />
		<MBanner v-if="locked" type="info" message="A system role's permissions are fixed." />
		<MCard v-if="!id" title="Role">
			<MField v-slot="f" label="Role name" required class="max-w-sm">
				<MInput v-model="name" :id="f.id" />
			</MField>
		</MCard>
		<MCard title="Permissions">
			<PermissionGrid v-model="grants" :disabled="!canSave" />
		</MCard>
	</JobPage>
</template>
