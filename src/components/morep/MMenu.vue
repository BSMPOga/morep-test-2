<script setup lang="ts">
import { DropdownMenuContent, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger } from "reka-ui";

// A shell dropdown (Avatar menu, Company switcher, New request menu): a trigger and a floating panel with
// MMenuItem rows. Elevation is for overlays only (D-26). Keyboard: arrows, Enter, Esc (reka-ui).
withDefaults(defineProps<{ align?: "start" | "end"; width?: "sm" | "md"; placement?: "top" | "bottom" }>(), {
	align: "end",
	width: "md",
	placement: "bottom",
});
const open = defineModel<boolean>("open", { default: false });
</script>

<template>
	<DropdownMenuRoot v-model:open="open" :modal="false">
		<DropdownMenuTrigger as-child><slot name="trigger" /></DropdownMenuTrigger>
		<DropdownMenuPortal>
			<DropdownMenuContent
				:align="align"
				:side="placement"
				:side-offset="8"
				class="z-50 flex flex-col rounded-md border border-line bg-surface-0 p-1 shadow-overlay"
				:class="width === 'sm' ? 'w-56' : 'w-72'"
			>
				<slot />
			</DropdownMenuContent>
		</DropdownMenuPortal>
	</DropdownMenuRoot>
</template>
