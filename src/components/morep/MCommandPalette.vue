<script setup lang="ts">
import { DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from "reka-ui";
import {
	ListboxContent,
	ListboxFilter,
	ListboxGroup,
	ListboxGroupLabel,
	ListboxItem,
	ListboxRoot,
} from "reka-ui";
import MIcon from "./MIcon.vue";
import type { IconName } from "./icons";

// Proposed "Command palette" (21:362), Ctrl+K / ⌘K. Four scopes (IA.5): screens and jobs, records the person can
// read, actions, and Ask a question (read-only). The caller does the searching and passes the sections.
export interface PaletteEntry {
	id: string;
	label: string;
	detail?: string;
	kind?: string; // right-aligned caption: "Purchase order", "Item", "Stock"
	icon?: IconName;
	readOnly?: boolean;
}
export interface PaletteSection {
	label: string;
	entries: PaletteEntry[];
}
defineProps<{ sections: PaletteSection[]; loading?: boolean }>();
const emit = defineEmits<{ choose: [entry: PaletteEntry] }>();
const open = defineModel<boolean>("open", { default: false });
const query = defineModel<string>("query", { default: "" });

function choose(value: unknown) {
	if (value && typeof value === "object") emit("choose", value as PaletteEntry);
	open.value = false;
}
</script>

<template>
	<DialogRoot v-model:open="open">
		<DialogPortal>
			<DialogOverlay class="fixed inset-0 z-40 bg-scrim" />
			<DialogContent
				:aria-describedby="undefined"
				class="fixed left-1/2 top-24 z-50 w-full max-w-2xl -translate-x-1/2 overflow-hidden rounded-lg border border-line bg-surface-0 shadow-overlay focus:outline-none"
			>
				<DialogTitle class="sr-only">Go to</DialogTitle>
				<ListboxRoot :model-value="undefined" by="id" highlight-on-hover @update:model-value="choose">
					<div class="flex h-14 items-center gap-2 border-b border-line px-4">
						<MIcon name="search" :size="20" class="text-muted" />
						<ListboxFilter
							aria-label="Go to"
							v-model="query"
							auto-focus
							class="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-muted focus-visible:outline-none"
							placeholder="Go to a screen, find a record, run an action, ask a question"
						/>
						<kbd class="rounded-sm border border-line px-1 text-caption text-muted">Esc</kbd>
					</div>
					<ListboxContent class="max-h-96 overflow-y-auto p-2">
						<p v-if="loading" class="px-2 py-2 text-caption text-muted">Searching…</p>
						<p v-else-if="!sections.some((s) => s.entries.length)" class="px-2 py-2 text-caption text-muted">
							Nothing matches “{{ query }}”. Try a document number, a name or a job.
						</p>
						<ListboxGroup
							v-for="section in sections.filter((s) => s.entries.length)"
							:key="section.label"
							class="mb-2"
						>
							<ListboxGroupLabel class="px-2 py-1 text-caption text-muted">{{
								section.label
							}}</ListboxGroupLabel>
							<ListboxItem
								v-for="entry in section.entries"
								:key="entry.id"
								:value="entry"
								class="flex h-control cursor-pointer items-center gap-2 rounded-sm px-2 text-label text-ink outline-none data-[highlighted]:bg-brand-tint"
							>
								<MIcon v-if="entry.icon" :name="entry.icon" :size="20" class="text-muted" />
								<span class="min-w-0 truncate">{{ entry.label }}</span>
								<span v-if="entry.detail" class="min-w-0 flex-1 truncate text-caption text-muted">{{
									entry.detail
								}}</span>
								<span v-else class="flex-1" />
								<span v-if="entry.readOnly" class="rounded-sm bg-surface-100 px-1 text-caption text-muted"
									>Read-only</span
								>
								<span v-if="entry.kind" class="shrink-0 text-caption text-muted">{{ entry.kind }}</span>
							</ListboxItem>
						</ListboxGroup>
					</ListboxContent>
				</ListboxRoot>
			</DialogContent>
		</DialogPortal>
	</DialogRoot>
</template>
