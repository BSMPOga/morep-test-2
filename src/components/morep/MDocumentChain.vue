<script setup lang="ts">
import { RouterLink, type RouteLocationRaw } from "vue-router";
import MIcon from "./MIcon.vue";

// PT-11 Document chain (Figma "Document chain node"): Done (green) → Current (brand) → Next (dashed). Click a node
// to open it. Replaces ERPNext's "Create" and "Connections" menus.
export interface ChainNode {
	job: string;
	number?: string | null;
	state: "done" | "current" | "next";
	to?: RouteLocationRaw;
}
defineProps<{ nodes: ChainNode[] }>();
const CLS = {
	done: "border border-success bg-success-tint",
	current: "border border-brand bg-brand-tint",
	next: "border border-dashed border-line-strong bg-surface-0",
} as const;
const ICON = { done: "check", current: "doc", next: "chevron_right" } as const;
const ICON_CLS = { done: "text-success", current: "text-brand", next: "text-muted" } as const;
</script>

<template>
	<nav aria-label="Document chain">
		<ol class="flex flex-wrap items-center gap-2">
			<template v-for="(node, i) in nodes" :key="i">
				<li v-if="i > 0" aria-hidden="true" class="text-muted"><MIcon name="chevron_right" :size="16" /></li>
				<li>
					<component
						:is="node.to ? RouterLink : 'div'"
						:to="node.to"
						class="flex items-center gap-2 rounded-sm px-2 py-1"
						:class="[CLS[node.state], node.to ? 'hover:underline' : '']"
						:aria-current="node.state === 'current' ? 'page' : undefined"
						:data-chain="node.state"
					>
						<MIcon :name="ICON[node.state]" :size="16" :class="ICON_CLS[node.state]" />
						<span class="flex flex-col">
							<span class="text-caption text-ink">{{ node.job }}</span>
							<span
								v-if="node.number"
								class="tabular text-code"
								:class="node.state === 'next' ? 'text-muted' : 'text-brand'"
								>{{ node.number }}</span
							>
							<span v-else class="text-caption text-muted">Not created yet</span>
						</span>
					</component>
				</li>
			</template>
		</ol>
	</nav>
</template>
