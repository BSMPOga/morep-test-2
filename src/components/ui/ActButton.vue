<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Button } from "frappe-ui";
import MButton from "../morep/MButton.vue";

// A document action button shared by the classic desk and the app: a Morep button inside the app, the classic
// one on the desk, so app screens never show desk-styled buttons.
const props = defineProps<{
	variant?: "solid" | "subtle";
	theme?: "red" | "gray" | "blue" | "green";
	loading?: boolean;
	disabled?: boolean;
}>();
const route = useRoute();
const inApp = computed(() => String(route?.path ?? "").startsWith("/app"));
const morep = computed(() =>
	props.theme === "red" ? "destructive" : props.variant === "solid" ? "primary" : "secondary",
);
</script>

<template>
	<MButton v-if="inApp" :variant="morep" :loading="loading" :disabled="disabled"><slot /></MButton>
	<Button v-else :variant="variant" :theme="theme" :loading="loading" :disabled="disabled"><slot /></Button>
</template>
