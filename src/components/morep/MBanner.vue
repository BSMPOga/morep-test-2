<script setup lang="ts">
import MIcon from "./MIcon.vue";
import type { IconName } from "./icons";

// Figma "Banner". Blocked (PT-03): plain cause with numbers, what is saved, the fix, who can override, BR ID as
// `reference`. Validation (PT-04), waiting (PT-05), success (PT-06), offline (PT-07) use the same component.
export type BannerType = "info" | "warning" | "blocked" | "success";
defineProps<{ type?: BannerType; message?: string; reference?: string }>();

const TYPES: Record<BannerType, { cls: string; icon: IconName; iconCls: string }> = {
	info: { cls: "border-brand bg-brand-tint", icon: "info", iconCls: "text-brand" },
	warning: { cls: "border-warning-line bg-warning-tint", icon: "alert", iconCls: "text-warning-strong" },
	blocked: { cls: "border-danger-line bg-danger-tint", icon: "blocked", iconCls: "text-danger" },
	success: { cls: "border-success bg-success-tint", icon: "check", iconCls: "text-success" },
};
</script>

<template>
	<div
		class="flex items-start gap-2 rounded-md border p-4"
		:class="TYPES[type ?? 'info'].cls"
		:role="type === 'blocked' || type === 'warning' ? 'alert' : 'status'"
		:data-banner="type ?? 'info'"
	>
		<MIcon :name="TYPES[type ?? 'info'].icon" :class="TYPES[type ?? 'info'].iconCls" class="mt-1" />
		<div class="flex min-w-0 flex-1 flex-col gap-1">
			<p class="text-body text-ink">
				<slot>{{ message }}</slot>
			</p>
			<slot name="details" />
			<p v-if="reference" class="text-caption text-muted">{{ reference }}</p>
			<div v-if="$slots.actions" class="mt-2 flex flex-wrap gap-2"><slot name="actions" /></div>
		</div>
	</div>
</template>
