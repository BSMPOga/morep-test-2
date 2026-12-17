<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MBanner, MButton, MCard, MCheckbox, MField, MInput, MStatusChip } from "../../components/morep";
import { apiRequest } from "../../api/client";
import { can } from "../../modules/access/access";
import { toFailure, type Failure } from "../../layouts/states";
import { getUser, listRoles, type RoleRow, type UserRow } from "../../pages/users/users.api";

// Invite a person (name, email, a temporary password, roles), or change a person's name and roles.
const route = useRoute();
const router = useRouter();
const id = computed(() => (route.params.id as string | undefined) || undefined);
const user = ref<UserRow | null>(null);
const roles = ref<RoleRow[]>([]);
const firstName = ref("");
const lastName = ref("");
const email = ref("");
const password = ref("");
const roleIds = ref<string[]>([]);
const loading = ref(true);
const busy = ref(false);
const failure = ref<Failure | null>(null);
const done = ref<string | null>(
	route.query.invited ? "Invitation sent. They must verify their email before signing in." : null,
);
const canSave = computed(() => (id.value ? can("core", "write") : can("core", "create")));
const missing = computed(() =>
	[
		!firstName.value.trim() && "first name",
		!lastName.value.trim() && "last name",
		!id.value && !email.value.trim() && "email",
		!id.value && password.value.length < 8 && "a password of at least 8 characters",
		!roleIds.value.length && "at least one role",
	].filter(Boolean),
);
const hasRole = (roleId: string) => roleIds.value.includes(roleId);
const setRole = (roleId: string, on: boolean) =>
	(roleIds.value = on ? [...roleIds.value, roleId] : roleIds.value.filter((value) => value !== roleId));

async function load() {
	loading.value = true;
	failure.value = null;
	try {
		roles.value = await listRoles();
		if (id.value) {
			user.value = await getUser(id.value);
			firstName.value = user.value.firstName ?? "";
			lastName.value = user.value.lastName ?? "";
			email.value = user.value.email;
			roleIds.value = user.value.roles.map((role) => role.id);
		}
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}

async function save() {
	if (missing.value.length) {
		failure.value = { state: "validation", message: `Add ${missing.value.join(", ")}.`, fieldErrors: [] };
		return;
	}
	busy.value = true;
	failure.value = null;
	done.value = null;
	try {
		if (id.value) {
			await apiRequest(`/users/${id.value}`, {
				auth: true,
				method: "PUT",
				body: { firstName: firstName.value, lastName: lastName.value },
			});
			await apiRequest(`/users/${id.value}/roles`, {
				auth: true,
				method: "PUT",
				body: { roleIds: roleIds.value },
			});
			done.value = "Saved.";
		} else {
			const created = await apiRequest<{ id: string }>("/users", {
				auth: true,
				body: {
					firstName: firstName.value,
					lastName: lastName.value,
					email: email.value,
					password: password.value,
					roleIds: roleIds.value,
				},
			});
			await router.push({ path: `/app/settings/users/${created.id}`, query: { invited: "1" } });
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
		:title="id ? [firstName, lastName].filter(Boolean).join(' ') || email || 'User' : 'Add a user'"
		:state="failure ? failure.state : loading ? 'loading' : 'default'"
		:failure="failure"
		@retry="load"
	>
		<template #status>
			<MStatusChip
				v-if="user"
				:tone="user.verified ? 'success' : 'warning'"
				:label="user.verified ? 'Active' : 'Awaiting verification'"
			/>
		</template>
		<template #actions>
			<MButton variant="secondary" to="/app/settings/users">Back to users</MButton>
			<MButton v-if="canSave" variant="primary" :loading="busy" @click="save">{{
				id ? "Save" : "Send invitation"
			}}</MButton>
		</template>

		<MBanner v-if="done" type="success" :message="done" />

		<MCard title="Account">
			<div class="grid gap-4 md:grid-cols-2">
				<MField v-slot="f" label="First name" required>
					<MInput v-model="firstName" :id="f.id" :disabled="!canSave" autocomplete="given-name" />
				</MField>
				<MField v-slot="f" label="Last name" required>
					<MInput v-model="lastName" :id="f.id" :disabled="!canSave" autocomplete="family-name" />
				</MField>
				<MField v-slot="f" label="Email" :required="!id" :help="id ? 'An email cannot change.' : undefined">
					<MInput v-model="email" kind="email" :id="f.id" :disabled="Boolean(id) || !canSave" />
				</MField>
				<MField v-if="!id" v-slot="f" label="Temporary password" required help="At least 8 characters.">
					<MInput v-model="password" kind="password" :id="f.id" autocomplete="new-password" />
				</MField>
			</div>
		</MCard>

		<MCard title="Roles">
			<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
				<MCheckbox
					v-for="role in roles"
					:key="role.id"
					:label="role.name"
					:disabled="!canSave"
					:model-value="hasRole(role.id)"
					@update:model-value="(on) => setRole(role.id, on)"
				/>
			</div>
		</MCard>
	</JobPage>
</template>
