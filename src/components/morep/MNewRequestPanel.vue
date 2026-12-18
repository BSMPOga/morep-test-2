<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from "vue";
import { useRouter } from "vue-router";
import MIcon from "./MIcon.vue";
import { can } from "../../modules/access/access";

const props = defineProps<{ open: boolean; projectTeam?: boolean }>();
const emit = defineEmits<{ "update:open": [boolean] }>();
const router = useRouter();
const panel = ref<HTMLElement | null>(null);
let trigger: HTMLElement | null = null;
let previousBodyOverflow = "";

watch(
	() => props.open,
	async (open) => {
		if (open) {
			previousBodyOverflow = document.body.style.overflow;
			document.body.style.overflow = "hidden";
			trigger = document.activeElement as HTMLElement | null;
			document.addEventListener("keydown", onKey);
			await nextTick();
			panel.value?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
		} else {
			document.body.style.overflow = previousBodyOverflow;
			document.removeEventListener("keydown", onKey);
			trigger?.focus();
		}
	},
	{ immediate: true },
);
onBeforeUnmount(() => {
	document.removeEventListener("keydown", onKey);
	if (props.open) document.body.style.overflow = previousBodyOverflow;
});

function onKey(event: KeyboardEvent) {
	if (!props.open) return;
	if (event.key === "Escape") {
		event.preventDefault();
		emit("update:open", false);
	}
	if (event.key === "Tab" && panel.value) {
		const focusable = [...panel.value.querySelectorAll<HTMLElement>("button:not(:disabled), a[href]")];
		if (!focusable.length) return;
		const first = focusable[0]!;
		const last = focusable.at(-1)!;
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}
}

function close() {
	emit("update:open", false);
}
function choose(to: string) {
	close();
	void router.push(to);
}
</script>

<template>
	<Teleport to="body">
		<div v-if="open" class="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="New request">
			<button
				type="button"
				class="absolute inset-0 z-0 h-full w-full bg-scrim"
				aria-label="Close new request"
				@click="close"
			/>
			<aside
				ref="panel"
				class="request-panel absolute right-0 top-0 z-10 flex h-dvh flex-col border-l border-line bg-surface-0 shadow-overlay max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:h-auto max-md:max-h-[85dvh] max-md:w-full max-md:overflow-y-auto max-md:rounded-t-lg max-md:p-2"
			>
				<div class="flex h-16 items-start justify-between border-b border-line px-4 py-2 max-md:h-12">
					<h2 class="text-heading text-ink">New request</h2>
					<div class="flex items-center gap-2">
						<span class="text-caption text-muted max-md:hidden">Esc</span>
						<button
							type="button"
							class="hidden h-12 min-w-12 items-center justify-center text-label text-brand max-md:flex"
							@click="close"
						>
							Close
						</button>
						<button
							type="button"
							class="flex h-10 w-10 items-center justify-center max-md:hidden"
							aria-label="Close"
							@click="close"
						>
							<MIcon name="close" :size="24" />
						</button>
					</div>
				</div>
				<div class="flex flex-col gap-4 p-4">
					<span class="mx-auto hidden h-1 w-10 rounded-full bg-line-strong max-md:block" aria-hidden="true" />
					<p class="text-body text-muted">
						Ask for something from any screen. It goes to the right person and you follow it in My requests.
					</p>
					<nav class="flex flex-col gap-2" aria-label="Request types">
						<button
							v-if="can('stock', 'create')"
							type="button"
							class="flex min-h-16 w-full items-center gap-4 rounded-md border border-line bg-surface-0 px-4 text-left text-label text-ink hover:bg-brand-tint"
							@click="choose('/app/buying/requests/new')"
						>
							<span class="flex-1">Purchase requisition</span
							><MIcon name="chevron_right" :size="20" class="text-muted" />
						</button>
						<button
							v-if="can('assets', 'create')"
							type="button"
							class="flex min-h-16 w-full items-center gap-4 rounded-md border border-line bg-surface-0 px-4 text-left text-label text-ink hover:bg-brand-tint"
							@click="choose('/app/assets/maintenance-plans/new')"
						>
							<span class="flex-1">Maintenance request</span
							><MIcon name="chevron_right" :size="20" class="text-muted" />
						</button>
						<button
							v-if="can('projects', 'create')"
							type="button"
							class="flex min-h-16 w-full items-center gap-4 rounded-md border border-line bg-surface-0 px-4 text-left text-label text-ink hover:bg-brand-tint"
							@click="choose('/app/projects/expense-claims/new')"
						>
							<span class="flex-1">Expense claim</span
							><MIcon name="chevron_right" :size="20" class="text-muted" />
						</button>
						<button
							type="button"
							class="flex min-h-16 w-full items-start gap-4 rounded-md border border-line bg-surface-0 px-4 py-4 text-left"
							:disabled="!projectTeam"
							:class="projectTeam ? 'text-ink hover:bg-brand-tint' : 'text-muted'"
							@click="projectTeam && choose('/app/projects/time/new')"
						>
							<span class="flex-1"
								><span class="block text-label">Time Sheet</span
								><span v-if="!projectTeam" class="mt-0.5 block text-caption"
									>Time Sheet is for people on a project team. Ask your project's manager to add you.</span
								></span
							>
							<MIcon v-if="projectTeam" name="chevron_right" :size="20" class="text-muted" />
						</button>
					</nav>
					<p
						v-if="!can('stock', 'create') && !can('assets', 'create') && !can('projects', 'create')"
						class="text-caption text-muted"
					>
						No new requests are available to your role.
					</p>
				</div>
			</aside>
		</div>
	</Teleport>
</template>
