<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import MStateView from "../components/morep/MStateView.vue";
import MPageHeader from "../components/morep/MPageHeader.vue";
import { SCREEN_ROUTES } from "../shell/screen-routes";
import { jobOfPath } from "../shell/nav";

// The screen of a job that isn't built yet (a red screen, or one whose package hasn't landed): the shell, the
// title and the "Not available yet" state. It makes no API calls.
const route = useRoute();
const screen = computed(() => SCREEN_ROUTES[route.matched.at(-1)?.path ?? ""]);
const title = computed(
	() =>
		(route.meta.title as string | undefined) ??
		jobOfPath(route.path)?.label ??
		screen.value?.title ??
		"This screen",
);
</script>

<template>
	<div class="mx-auto flex w-full max-w-content flex-col gap-4 p-4 md:p-8" data-screen="not-available">
		<MPageHeader :title="title" :subtitle="screen ? `${screen.code} · Figma ${screen.node}` : undefined" />
		<MStateView
			v-if="route.meta.notFound"
			state="empty"
			empty-title="This page does not exist"
			empty-reason="Check the address, or use Go to (Ctrl+K) to find the job you need."
		/>
		<MStateView v-else state="unavailable" :unavailable-what="title" />
	</div>
</template>
