<script setup lang="ts">
import { computed } from "vue";
import { ACTIONS, RESOURCES, type Action, type PermissionGrant, type Resource } from "../../shared";
import { MCheckbox } from "../../components/morep";

// What a role may do: a module per row, an action per column. Ticking a box grants that action on that module.
const props = defineProps<{ disabled?: boolean }>();
const model = defineModel<PermissionGrant[]>({ default: () => [] });
const granted = computed(() => new Map(model.value.map((grant) => [grant.resource, new Set(grant.actions)])));
const isOn = (resource: Resource, action: Action) => granted.value.get(resource)?.has(action) ?? false;
function toggle(resource: Resource, action: Action, on: boolean) {
	const next = new Map(granted.value);
	const actions = new Set(next.get(resource) ?? []);
	if (on) actions.add(action);
	else actions.delete(action);
	next.set(resource, actions);
	model.value = [...next]
		.filter(([, set]) => set.size > 0)
		.map(([resource, set]) => ({ resource, actions: ACTIONS.filter((a) => set.has(a)) }));
}
const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
</script>

<template>
	<div class="overflow-x-auto" tabindex="0" role="region" aria-label="Permissions">
		<table class="w-full text-body-list">
			<thead>
				<tr class="border-b border-line text-left text-label text-muted">
					<th class="p-2">Module</th>
					<th v-for="action in ACTIONS" :key="action" class="p-2 text-center">{{ label(action) }}</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="resource in RESOURCES" :key="resource" class="border-b border-line last:border-0">
					<td class="whitespace-nowrap p-2 text-ink">{{ label(resource) }}</td>
					<td v-for="action in ACTIONS" :key="action" class="p-2">
						<div class="flex justify-center">
							<MCheckbox
								:aria-label="`${label(resource)} ${action}`"
								:disabled="props.disabled"
								:model-value="isOn(resource, action)"
								@update:model-value="(on) => toggle(resource, action, on)"
							/>
						</div>
					</td>
				</tr>
			</tbody>
		</table>
	</div>
</template>
