<script setup lang="ts">
import {
	ComboboxAnchor,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxPortal,
	ComboboxRoot,
	ComboboxTrigger,
	ComboboxViewport,
} from "reka-ui";
import { computed, watch } from "vue";
import MIcon from "./MIcon.vue";
import { controlClasses, innerControl } from "./controlClasses";

// A searchable pick-one field in the Morep box (Figma Field type Search/Select), on reka-ui's combobox primitives.
// Options are filtered by the caller (server search); `query` is the typed text, `open` the list.
export interface ComboOption {
	id: string;
	name: string;
	description?: string;
}
const props = defineProps<{
	id?: string;
	options: ComboOption[];
	placeholder?: string;
	invalid?: boolean;
	disabled?: boolean;
	describedBy?: string;
	loading?: boolean;
	more?: boolean;
	displayName?: string;
	emptyText?: string;
}>();
const emit = defineEmits<{ loadMore: [] }>();
const model = defineModel<string>({ default: "" });
const query = defineModel<string>("query", { default: "" });
const open = defineModel<boolean>("open", { default: false });

// The input shows the chosen option's name, never its id: reka-ui refills the input from the value when an option
// is picked or the field loses focus, so it is given the name to show.
const nameOf = (value: unknown) => {
	if (!value) return "";
	const id = String(value);
	return (
		props.options.find((option) => option.id === id)?.name ??
		(id === model.value ? props.displayName : "") ??
		""
	);
};
const canClear = computed(() => Boolean(model.value) && !props.disabled);
function clear() {
	model.value = "";
	query.value = "";
}

// The input shows the chosen option's name while closed and the typed text while open.
watch(
	() => [props.displayName, open.value] as const,
	([name, isOpen]) => {
		if (!isOpen) query.value = name ?? "";
	},
	{ immediate: true },
);
</script>

<template>
	<ComboboxRoot
		v-model="model"
		v-model:open="open"
		:ignore-filter="true"
		:disabled="disabled"
		class="relative w-full"
	>
		<ComboboxAnchor :class="controlClasses({ invalid, disabled })">
			<MIcon name="search" class="text-muted" />
			<ComboboxInput
				:id="id"
				v-model="query"
				:class="innerControl"
				:placeholder="placeholder"
				:aria-invalid="invalid || undefined"
				:aria-describedby="describedBy"
				:display-value="nameOf"
				@focus="open = true"
			/>
			<button
				v-if="canClear"
				type="button"
				class="rounded-sm text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
				aria-label="Clear"
				@click="clear"
			>
				<MIcon name="close" :size="16" />
			</button>
			<ComboboxTrigger v-if="!disabled" class="text-muted" aria-label="Show options"
				><MIcon name="chevron_down"
			/></ComboboxTrigger>
			<MIcon v-else name="lock" :size="16" class="text-muted" />
		</ComboboxAnchor>
		<ComboboxPortal>
			<ComboboxContent
				position="popper"
				:side-offset="4"
				class="z-50 max-h-72 w-[var(--reka-combobox-trigger-width)] overflow-y-auto rounded-md border border-line bg-surface-0 p-1 shadow-overlay"
			>
				<ComboboxViewport>
					<p v-if="loading" class="px-2 py-2 text-caption text-muted">Searching…</p>
					<ComboboxEmpty v-else class="px-2 py-2 text-caption text-muted">{{
						emptyText ?? "No matches"
					}}</ComboboxEmpty>
					<ComboboxItem
						v-for="option in options"
						:key="option.id"
						:value="option.id"
						class="flex h-list-row cursor-pointer items-center gap-2 rounded-sm px-2 text-body-list text-ink outline-none data-[highlighted]:bg-brand-tint data-[state=checked]:text-brand"
					>
						<span class="min-w-0 flex-1 truncate" :title="option.name">{{ option.name }}</span>
						<span v-if="option.description" class="truncate text-caption text-muted">{{
							option.description
						}}</span>
						<MIcon v-if="option.id === model" name="check" :size="16" class="text-brand" />
					</ComboboxItem>
					<button
						v-if="more && !loading"
						type="button"
						class="h-list-row w-full rounded-sm px-2 text-left text-label text-brand hover:bg-brand-tint"
						@click="emit('loadMore')"
					>
						Load more
					</button>
				</ComboboxViewport>
			</ComboboxContent>
		</ComboboxPortal>
	</ComboboxRoot>
</template>
