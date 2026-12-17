<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import JobPage from "../../layouts/JobPage.vue";
import { MCard, MEmptyState, MField, MLinkField, MSelect, MStatusChip } from "../../components/morep";
import { apiRequest } from "../../api/client";
import { can } from "../../modules/access/access";
import { ganttBars } from "../../modules/projects/board";
import { toFailure, type Failure } from "../../layouts/states";
import { formatDate } from "../../shared/format";
import { TASK_STATUSES } from "../../shared";

// A project's tasks, as on the classic Gantt and Kanban pages: bars from expected start to end (overdue in red,
// done in green), or a column per status where moving a card saves the task's new status (the task's rules apply).
interface TaskRow {
	id: string;
	name: string;
	subject: string;
	projectId: string | null;
	status: string;
	expStartDate: string | null;
	expEndDate: string | null;
	overdue?: boolean;
}
const route = useRoute();
const router = useRouter();
const view = computed(() => (route.meta.view === "kanban" ? "kanban" : "gantt"));
const project = computed({
	get: () => String(route.query.project ?? ""),
	set: (value: string) => void router.replace({ query: value ? { project: value } : {} }),
});
const tasks = ref<TaskRow[]>([]);
const loading = ref(false);
const busy = ref(false);
const failure = ref<Failure | null>(null);
const canMove = computed(() => can("projects", "write"));
const own = computed(() => tasks.value.filter((task) => task.projectId === project.value));
const chart = computed(() => ganttBars(own.value));
const columns = computed(() =>
	TASK_STATUSES.map((status) => ({ status, tasks: own.value.filter((task) => task.status === status) })),
);
const statuses = TASK_STATUSES.map((value) => ({ value, label: value }));

async function load() {
	loading.value = true;
	failure.value = null;
	try {
		tasks.value = await apiRequest<TaskRow[]>("/masters/Task", { auth: true });
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		loading.value = false;
	}
}
async function move(task: TaskRow, status: string) {
	if (task.status === status || !canMove.value) return;
	busy.value = true;
	failure.value = null;
	try {
		await apiRequest(`/masters/Task/${task.id}`, { auth: true, method: "PUT", body: { status } });
		await load();
	} catch (cause) {
		failure.value = toFailure(cause);
	} finally {
		busy.value = false;
	}
}
const dragged = ref<TaskRow | null>(null);
const drop = (status: string) => dragged.value && void move(dragged.value, status);
const tone = (task: TaskRow) =>
	task.overdue ? "danger" : task.status === "Completed" ? "success" : "neutral";

watch(project, load);
onMounted(load);
</script>

<template>
	<JobPage
		:title="view === 'gantt' ? 'Project Gantt' : 'Task Kanban'"
		:status-line="view === 'gantt' ? 'Tasks on a timeline' : 'Tasks by status; drag a card to move it'"
		:state="failure ? failure.state : loading && !tasks.length ? 'loading' : 'default'"
		:failure="failure"
		@retry="load"
	>
		<MCard title="Project">
			<MField v-slot="f" label="Project" class="max-w-sm">
				<MLinkField v-model="project" doctype="Project" :id="f.id" placeholder="Choose a project" />
			</MField>
		</MCard>

		<MEmptyState v-if="!project" title="Choose a project" reason="Its tasks appear here." />

		<MCard v-else-if="view === 'gantt'" title="Timeline">
			<MEmptyState
				v-if="!chart.bars.length"
				title="No tasks with expected dates"
				reason="Give tasks an expected start or end date to see them here."
			/>
			<div v-else role="list" aria-label="Gantt" class="flex flex-col gap-2">
				<div class="flex justify-between pl-52 text-caption text-muted">
					<span>{{ formatDate(chart.from) }}</span
					><span>{{ formatDate(chart.to) }}</span>
				</div>
				<div
					v-for="bar in chart.bars"
					:key="bar.id"
					role="listitem"
					:aria-label="`${bar.subject}, ${formatDate(bar.start)} to ${formatDate(bar.end)}`"
					class="flex items-center gap-3"
				>
					<span class="w-48 shrink-0 truncate text-body-list text-ink" :title="bar.subject">{{
						bar.subject
					}}</span>
					<div class="relative h-6 flex-1 rounded-sm bg-surface-100">
						<div
							class="absolute h-6 rounded-sm"
							:class="bar.overdue ? 'bg-danger' : bar.done ? 'bg-success' : 'bg-brand'"
							:style="{ left: `${bar.left}%`, width: `${Math.max(bar.width, 1)}%` }"
							:title="`${formatDate(bar.start)} → ${formatDate(bar.end)}`"
						/>
					</div>
				</div>
				<p class="flex gap-4 pl-52 text-caption text-muted">
					<span><span class="mr-1 inline-block size-2 rounded-full bg-brand" />Open</span>
					<span><span class="mr-1 inline-block size-2 rounded-full bg-success" />Done</span>
					<span><span class="mr-1 inline-block size-2 rounded-full bg-danger" />Overdue</span>
				</p>
			</div>
		</MCard>

		<div v-else class="overflow-x-auto" tabindex="0" role="region" aria-label="Task board">
			<div class="grid min-w-[64rem] grid-cols-5 gap-3">
				<section
					v-for="column in columns"
					:key="column.status"
					:aria-label="column.status"
					class="flex min-h-48 flex-col gap-2 rounded-md border border-line bg-surface-100 p-2"
					@dragover.prevent
					@drop="drop(column.status)"
				>
					<h2 class="flex items-center justify-between px-1 text-label text-ink">
						{{ column.status }}<span class="text-caption text-muted">{{ column.tasks.length }}</span>
					</h2>
					<article
						v-for="task in column.tasks"
						:key="task.id"
						:draggable="canMove"
						:aria-label="task.subject"
						class="flex flex-col gap-2 rounded-md border border-line bg-surface-0 p-2"
						:class="canMove ? 'cursor-grab' : ''"
						@dragstart="dragged = task"
					>
						<p class="text-body-list text-ink">{{ task.subject }}</p>
						<div class="flex items-center justify-between gap-2">
							<span class="text-caption text-muted">{{ task.name }}</span>
							<MStatusChip
								:tone="tone(task)"
								:label="task.expEndDate ? formatDate(task.expEndDate) : 'No end date'"
							/>
						</div>
						<label :for="`status-${task.id}`" class="sr-only">Status of {{ task.subject }}</label>
						<MSelect
							:id="`status-${task.id}`"
							:model-value="task.status"
							:options="statuses"
							:disabled="busy || !canMove"
							required
							@update:model-value="(status) => move(task, status)"
						/>
					</article>
				</section>
			</div>
		</div>
	</JobPage>
</template>
