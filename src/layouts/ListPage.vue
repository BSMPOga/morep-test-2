<script setup lang="ts" generic="Row extends Record<string, unknown>">
import { computed, getCurrentInstance } from "vue";
import MPageHeader from "../components/morep/MPageHeader.vue";
import MTable, { type TableColumn } from "../components/morep/MTable.vue";
import MStateView from "../components/morep/MStateView.vue";
import MErrorWithReference from "../components/morep/MErrorWithReference.vue";
import MButton from "../components/morep/MButton.vue";
import MBulkActionBar from "../components/morep/MBulkActionBar.vue";
import type { Failure, ScreenState } from "./states";

// PT-14 Lists: title and one Primary, filters, a 36 px table (D-04) with status chips, paging, bulk actions on
// selection, and the empty / loading / error / denied states (PT-08, PT-09, PT-19).
const props = withDefaults(
	defineProps<{
		title: string;
		columns: TableColumn<Row>[];
		rows: Row[];
		total?: number;
		offset?: number;
		limit?: number;
		state?: ScreenState;
		failure?: Failure | null;
		emptyTitle?: string;
		emptyReason?: string;
		rowKey?: keyof Row & string;
		selectable?: boolean;
		noun?: string;
	}>(),
	{ offset: 0, limit: 20, state: "default", noun: "rows" },
);
const emit = defineEmits<{ page: [offset: number]; retry: []; rowClick: [row: Row] }>();
const instance = getCurrentInstance();
const rowClick = computed(() =>
	instance?.vnode.props?.onRowClick ? { rowClick: (row: Row) => emit("rowClick", row) } : {},
);
const selected = defineModel<unknown[]>("selected", { default: () => [] });
const range = computed(() => {
	if (!props.total) return "";
	const end = Math.min(props.offset + props.rows.length, props.total);
	return `${props.offset + 1}–${end} of ${props.total}`;
});
</script>

<template>
	<div class="mx-auto flex w-full max-w-content flex-col gap-4 p-4 md:p-8" :data-state="state">
		<MPageHeader :title="title"
			><template #actions><slot name="actions" /></template
		></MPageHeader>
		<div v-if="$slots.filters" class="flex flex-wrap items-end gap-4"><slot name="filters" /></div>
		<MStateView v-if="state === 'denied'" state="denied" :denied-what="title" />
		<MErrorWithReference
			v-else-if="state === 'error'"
			:message="failure?.message"
			:reference="failure?.reference"
			@retry="emit('retry')"
		/>
		<MStateView
			v-else-if="state === 'empty' || (state === 'default' && !rows.length)"
			state="empty"
			:empty-title="emptyTitle ?? `No ${noun} yet`"
			:empty-reason="emptyReason"
		/>
		<template v-else>
			<MBulkActionBar v-if="selectable && selected.length" :count="selected.length" :noun="noun"
				><slot name="bulk" :selected="selected"
			/></MBulkActionBar>
			<MTable
				v-model:selected="selected"
				:caption="title"
				:columns="columns"
				:rows="rows"
				:row-key="rowKey"
				:loading="state === 'loading'"
				:selectable="selectable"
				v-on="rowClick"
			>
				<template v-for="col in columns" :key="col.key" #[`cell-${col.key}`]="slotProps"
					><slot :name="`cell-${col.key}`" v-bind="slotProps"
				/></template>
			</MTable>
			<nav
				v-if="total && total > limit"
				aria-label="Pages"
				class="flex items-center justify-end gap-4 text-label text-muted"
			>
				<span>{{ range }}</span>
				<MButton
					variant="tertiary"
					:disabled="offset === 0"
					@click="emit('page', Math.max(0, offset - limit))"
					>Previous</MButton
				>
				<MButton variant="tertiary" :disabled="offset + limit >= total" @click="emit('page', offset + limit)"
					>Next</MButton
				>
			</nav>
		</template>
	</div>
</template>
