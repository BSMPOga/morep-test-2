<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, type RouteLocationRaw } from "vue-router";
import MIcon from "./MIcon.vue";
import type { IconName } from "./icons";

// Figma "Button" (desktop, 40 px) and "Button / Touch" (48 px). One Primary per screen (D-11); the label is a verb
// naming the outcome. With `to` it renders a router link that looks like a button.
export type ButtonVariant = "primary" | "secondary" | "tertiary" | "destructive";
const props = withDefaults(
	defineProps<{
		variant?: ButtonVariant;
		size?: "md" | "touch";
		icon?: IconName;
		iconRight?: IconName;
		disabled?: boolean;
		loading?: boolean;
		type?: "button" | "submit" | "reset";
		to?: RouteLocationRaw;
		block?: boolean;
	}>(),
	{ variant: "secondary", size: "md", type: "button" },
);

const VARIANTS: Record<ButtonVariant, { on: string; off: string }> = {
	primary: { on: "bg-brand text-surface-0 hover:bg-brand-strong", off: "bg-line text-muted" },
	secondary: {
		on: "border border-line-strong bg-surface-0 text-brand hover:border-brand hover:bg-brand-tint hover:text-brand-strong",
		off: "border border-line bg-surface-0 text-muted",
	},
	tertiary: { on: "text-brand hover:bg-brand-tint hover:text-brand-strong", off: "text-muted" },
	destructive: {
		on: "border border-danger bg-surface-0 text-danger hover:bg-danger-tint",
		off: "border border-line bg-surface-0 text-muted",
	},
};
const inactive = computed(() => props.disabled || props.loading);
const classes = computed(() => [
	"inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 text-label transition-colors",
	props.size === "touch" ? "h-touch" : "h-control",
	props.block ? "w-full" : "",
	inactive.value ? `${VARIANTS[props.variant].off} cursor-not-allowed` : VARIANTS[props.variant].on,
]);
const iconSize = computed(() => (props.size === "touch" ? 24 : 20));
</script>

<template>
	<RouterLink v-if="to && !inactive" :to="to" :class="classes" :data-variant="variant">
		<MIcon v-if="icon" :name="icon" :size="iconSize" />
		<slot />
		<MIcon v-if="iconRight" :name="iconRight" :size="iconSize" />
	</RouterLink>
	<button
		v-else
		:type="type"
		:class="classes"
		:disabled="inactive"
		:aria-busy="loading || undefined"
		:data-variant="variant"
	>
		<MIcon v-if="loading" name="sync" :size="iconSize" class="animate-spin" />
		<MIcon v-else-if="icon" :name="icon" :size="iconSize" />
		<slot />
		<MIcon v-if="iconRight" :name="iconRight" :size="iconSize" />
	</button>
</template>
