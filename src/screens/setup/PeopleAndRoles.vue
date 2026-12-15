<script setup lang="ts">
import { computed, ref, watch } from "vue";
import JobPage from "../../layouts/JobPage.vue";
import { useAction, useLoad } from "../../layouts/states";
import MButton from "../../components/morep/MButton.vue";
import MCard from "../../components/morep/MCard.vue";
import MCheckbox from "../../components/morep/MCheckbox.vue";
import MBanner from "../../components/morep/MBanner.vue";
import MStatusChip from "../../components/morep/MStatusChip.vue";
import MTable, { type TableColumn } from "../../components/morep/MTable.vue";
import { can } from "../../modules/access/access";
import { listRoles, pageUsers, type RoleRow, type UserRow } from "../../pages/users/users.api";
import { flags } from "../../shared/flags";
import { setUserRoles } from "./setup.api";

// SET.2.1 Give a person access. Real: people (GET /users/page), roles with what they give (GET /roles) and Save
// access (PUT /users/:id/roles). Held back (CAP-04, CAP-07, flag separationOfDuties): the separation-of-duties
// conflict banner and "Request exception" — the API has no SoD rules (api-gaps.md); the flag shows a client-side
// example for Stock User + Stock Manager.
const people = useLoad(
	() => pageUsers({ limit: 100, order: "name" }),
	(page) => page.rows.length === 0,
);
const roles = useLoad(listRoles);
void people.reload();
void roles.reload();

const selectedId = ref<string | null>(null);
const chosen = ref<string[]>([]);
const person = computed<UserRow | null>(
	() => people.data.value?.rows.find((row) => row.id === selectedId.value) ?? null,
);
watch(person, (row) => (chosen.value = row ? row.roles.map((role) => role.id) : []));

const editable = computed(() => can("core", "write"));
const chosenRoles = computed<RoleRow[]>(
	() => roles.data.value?.filter((role) => chosen.value.includes(role.id)) ?? [],
);
const gives = (role: RoleRow) =>
	role.grants.map((grant) => `${grant.resource}: ${grant.actions.join(", ")}`).join(" · ") || "Nothing yet";
const conflict = computed(() => {
	if (!flags.separationOfDuties) return null;
	const names = chosenRoles.value.map((role) => role.name);
	return names.includes("Stock User") && names.includes("Stock Manager")
		? "Stock User + Stock Manager on the same person lets them count stock and approve their own count variance. Remove Stock Manager, or ask for a documented exception (reviewed every 90 days)."
		: null;
});

const save = useAction(async () => {
	const row = await setUserRoles(selectedId.value!, chosen.value);
	await people.reload();
	return row;
});
const saved = ref(false);
async function saveAccess() {
	saved.value = false;
	if (await save.run()) saved.value = true;
}
const choose = (row: UserRow) => {
	selectedId.value = row.id;
	saved.value = false;
};
const toggle = (id: string, on: boolean) =>
	(chosen.value = on ? [...chosen.value, id] : chosen.value.filter((x) => x !== id));

const peopleColumns: TableColumn<UserRow>[] = [
	{ key: "fullName", label: "Person" },
	{ key: "email", label: "Email" },
	{ key: "roleNames", label: "Roles", value: (row) => row.roles.map((role) => role.name).join(", ") },
];
const roleColumns: TableColumn<RoleRow>[] = [
	{ key: "name", label: "Role" },
	{ key: "gives", label: "Gives", value: gives },
];
const state = computed(() => {
	if (people.state.value !== "default") return people.state.value;
	return save.failure.value?.state === "blocked" ? "blocked" : "default";
});
</script>

<template>
	<JobPage
		:title="person ? `Person: ${person.fullName}` : 'People and roles'"
		:subtitle="person ? person.email : undefined"
		:state="state"
		:failure="people.failure.value ?? save.failure.value"
		@retry="people.reload"
	>
		<template #status>
			<MStatusChip v-if="conflict" tone="danger" label="Conflict" />
		</template>
		<template #actions>
			<MButton v-if="conflict" :disabled="!editable">Request exception</MButton>
			<MButton
				variant="primary"
				:disabled="!person || !editable || !!conflict || save.pending.value"
				@click="saveAccess"
			>
				Save access
			</MButton>
		</template>
		<template #banner>
			<MBanner v-if="conflict" type="blocked" :message="conflict" reference="SoD rule SOD-STK-01" />
			<MBanner v-else-if="saved" type="success" message="Access saved." />
		</template>
		<MCard title="People">
			<MTable
				:columns="peopleColumns"
				:rows="people.data.value?.rows ?? []"
				:loading="people.loading.value"
				caption="People"
				:highlight="selectedId"
				:row-label="(row) => `Open ${row.fullName}`"
				@row-click="choose"
			/>
		</MCard>
		<MCard v-if="person" title="What this person can do">
			<ul class="flex flex-col gap-2" aria-label="Roles">
				<li v-for="role in roles.data.value ?? []" :key="role.id">
					<MCheckbox
						:model-value="chosen.includes(role.id)"
						:label="role.name"
						:disabled="!editable"
						@update:model-value="toggle(role.id, $event)"
					/>
				</li>
			</ul>
			<MTable :columns="roleColumns" :rows="chosenRoles" caption="Roles this person has" />
		</MCard>
	</JobPage>
</template>
