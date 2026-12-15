import { computed, ref, watch, type Ref } from "vue";
import type { PaletteEntry, PaletteSection } from "../components/morep/MCommandPalette.vue";
import { searchOptions } from "../modules/masters/masters.api";
import { grants } from "../modules/access/access";
import { flags } from "../shared/flags";
import { NEW_REQUESTS } from "./nav";
import { railModules } from "./me";

// Go to (Ctrl+K), IA.5 scopes: 1 screens and jobs (menu tree), 2 records the person can read (exact names and
// codes; items, suppliers, customers for now — api-gaps.md: no global record search), 3 actions, 4 ask a question.
const RECORD_DOCTYPES = [
	{ doctype: "Item", kind: "Item" },
	{ doctype: "Supplier", kind: "Supplier" },
	{ doctype: "Customer", kind: "Customer" },
] as const;

export function useGoTo(query: Ref<string>) {
	const records = ref<PaletteEntry[]>([]);
	const loading = ref(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let latest = 0;
	const term = computed(() => query.value.trim().toLowerCase());

	watch(term, (q) => {
		clearTimeout(timer);
		records.value = [];
		if (q.length < 2) return;
		timer = setTimeout(async () => {
			const request = ++latest;
			loading.value = true;
			const found = await Promise.all(
				RECORD_DOCTYPES.map(({ doctype, kind }) =>
					searchOptions(doctype, { q, limit: 3 })
						.then((rows) =>
							rows.map((r) => ({ id: `r:${doctype}:${r.id}`, label: r.name, kind, icon: "doc" as const })),
						)
						.catch(() => []),
				),
			);
			if (request !== latest) return;
			records.value = found.flat();
			loading.value = false;
		}, 250);
	});

	const sections = computed<PaletteSection[]>(() => {
		const q = term.value;
		const match = (text: string) => !q || text.toLowerCase().includes(q);
		const screens: PaletteEntry[] = [];
		const seen = new Set<string>();
		for (const module of railModules.value) {
			for (const group of module.groups) {
				for (const job of group.jobs) {
					if (seen.has(job.to) || !(match(job.label) || match(module.label))) continue;
					seen.add(job.to);
					screens.push({ id: `s:${job.to}`, label: job.label, kind: module.label, icon: module.icon });
				}
			}
		}
		const actions = NEW_REQUESTS.filter(
			(a) =>
				(a.resource === "any" ||
					grants.value.some((grant) => grant.resource === a.resource && grant.actions.includes("create"))) &&
				match(a.label),
		).map((a) => ({ id: `s:${a.to}`, label: a.label, kind: "New request", icon: a.icon }));
		const ask: PaletteEntry[] =
			q && flags.askQuestion
				? [
						{
							id: `a:${query.value.trim()}`,
							label: "Ask a question",
							detail: `“${query.value.trim()}”`,
							icon: "reports",
							readOnly: true,
						},
					]
				: [];
		return [
			{ label: "Screens and jobs", entries: screens.slice(0, q ? 8 : 6) },
			{ label: "Records", entries: records.value },
			{ label: "Actions", entries: actions.slice(0, 4) },
			...(flags.askQuestion ? [{ label: "Ask a question", entries: ask }] : []),
		];
	});

	// Where an entry goes.
	function target(entry: PaletteEntry): string {
		if (entry.id.startsWith("s:")) return entry.id.slice(2);
		if (entry.id.startsWith("r:")) {
			const [, doctype, id] = entry.id.split(":");
			return `/app/r/${encodeURIComponent(doctype ?? "")}/${id}`;
		}
		return `/app/reports/ask?q=${encodeURIComponent(entry.id.slice(2))}`;
	}
	return { sections, loading, target };
}
