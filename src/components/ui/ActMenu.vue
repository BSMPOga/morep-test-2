<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Button, Dropdown } from "frappe-ui";
import MButton from "../morep/MButton.vue";
import MMenu from "../morep/MMenu.vue";
import MMenuItem from "../morep/MMenuItem.vue";

// A document action with a choice (e.g. which supplier's quotation to create): a Morep menu inside the app, the
// classic dropdown on the desk.
defineProps<{ label: string; options: { label: string; onClick: () => unknown }[]; loading?: boolean }>();
const route = useRoute();
const inApp = computed(() => String(route?.path ?? "").startsWith("/app"));
</script>

<template>
	<MMenu v-if="inApp" align="end">
		<template #trigger>
			<MButton variant="primary" icon-right="chevron_down" :loading="loading">{{ label }}</MButton>
		</template>
		<MMenuItem v-for="option in options" :key="option.label" @select="option.onClick()">{{
			option.label
		}}</MMenuItem>
	</MMenu>
	<Dropdown v-else :options="options">
		<Button variant="solid" :loading="loading">{{ label }}</Button>
	</Dropdown>
</template>
