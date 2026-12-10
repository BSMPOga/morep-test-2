<script setup lang="ts">
import { computed } from "vue";

// PT-15 AI draft with confidence: "NN% sure"; below 90% the field is labelled "please check".
const props = defineProps<{ value: number }>();
const low = computed(() => props.value < 90);
</script>

<template>
	<span class="text-caption" :class="low ? 'text-danger' : 'text-muted'" :data-confidence="value">
		{{ value }}% sure<template v-if="low">: please check</template>
	</span>
</template>
