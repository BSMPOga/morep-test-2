<script setup lang="ts">
import { DropdownMenuItem } from "reka-ui";
import { useRouter, type RouteLocationRaw } from "vue-router";
import MIcon from "./MIcon.vue";
import type { IconName } from "./icons";

const props = defineProps<{
	icon?: IconName;
	to?: RouteLocationRaw;
	checked?: boolean;
	tone?: "danger";
	disabled?: boolean;
}>();
const emit = defineEmits<{ select: [] }>();
const router = useRouter();
function onSelect() {
	emit("select");
	if (props.to) void router.push(props.to);
}
</script>

<template>
	<DropdownMenuItem
		:disabled="disabled"
		class="flex h-control cursor-pointer items-center gap-2 rounded-sm px-2 text-label outline-none data-[disabled]:cursor-default data-[highlighted]:bg-brand-tint data-[disabled]:text-muted"
		:class="tone === 'danger' ? 'text-danger' : 'text-ink'"
		@select="onSelect"
	>
		<MIcon v-if="icon" :name="icon" :size="20" class="text-muted" />
		<span class="min-w-0 flex-1 truncate"><slot /></span>
		<MIcon v-if="checked" name="check" :size="16" class="text-brand" label="Current" />
	</DropdownMenuItem>
</template>
