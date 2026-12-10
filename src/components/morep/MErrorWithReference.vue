<script setup lang="ts">
import MBanner from "./MBanner.vue";
import MButton from "./MButton.vue";

// Proposed "Error with reference" (PT-19): plain words, what is saved, try again, a reference people can quote
// (ERR-yyyy-mm-dd-nnnn, D-33). Never a stack trace.
defineProps<{ message?: string; saved?: string; reference?: string; retryLabel?: string }>();
defineEmits<{ retry: [] }>();
</script>

<template>
	<MBanner type="blocked" :reference="reference ? `Reference ${reference}` : undefined" data-error-reference>
		{{ message ?? "Something went wrong on our side." }}
		{{ saved ?? "Nothing was lost: what you entered is still here." }}
		<template #actions>
			<MButton variant="secondary" icon="sync" @click="$emit('retry')">{{
				retryLabel ?? "Try again"
			}}</MButton>
		</template>
	</MBanner>
</template>
