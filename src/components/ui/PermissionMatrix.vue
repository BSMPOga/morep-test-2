<script setup lang="ts">
import { ACTIONS, RESOURCES, type Action, type PermissionGrant, type Resource } from "../../shared";
import { Checkbox } from "frappe-ui";
import { computed } from "vue";

// Module-by-action grid. Ticking a box grants that action on that module. Emits the full set of grants.
const props = defineProps<{ disabled?: boolean }>();
const model = defineModel<PermissionGrant[]>({ default: () => [] });

const granted = computed(() => {
	const map = new Map<Resource, Set<Action>>();
	for (const grant of model.value) {
		map.set(grant.resource, new Set(grant.actions));
	}
	return map;
});

const isOn = (resource: Resource, action: Action) => granted.value.get(resource)?.has(action) ?? false;

function toggle(resource: Resource, action: Action, on: boolean) {
	const next = new Map(granted.value);
	const actions = new Set(next.get(resource) ?? []);
	if (on) {
		actions.add(action);
	} else {
		actions.delete(action);
	}
	next.set(resource, actions);
	model.value = [...next]
		.filter(([, set]) => set.size > 0)
		.map(([res, set]) => ({ resource: res, actions: ACTIONS.filter((a) => set.has(a)) }));
}

const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
</script>

<template>
	<div class="app-table-scroll" tabindex="0" role="region" aria-label="Permission matrix">
		<table class="app-table">
			<thead>
				<tr>
					<th class="table-column-wide">Module</th>
					<th v-for="action in ACTIONS" :key="action" class="table-column-compact text-center">
						{{ label(action) }}
					</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="resource in RESOURCES" :key="resource">
					<td class="whitespace-nowrap p-2 align-middle text-base">{{ label(resource) }}</td>
					<td v-for="action in ACTIONS" :key="action" class="table-column-compact text-center">
						<div class="flex justify-center">
							<Checkbox
								:aria-label="`${label(resource)} ${action}`"
								:disabled="props.disabled"
								:model-value="isOn(resource, action)"
								@update:model-value="
									(on: boolean | 0 | 1 | undefined) => toggle(resource, action, Boolean(on))
								"
							/>
						</div>
					</td>
				</tr>
			</tbody>
		</table>
	</div>
</template>
