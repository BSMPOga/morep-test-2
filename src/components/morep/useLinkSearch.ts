import { computed, onBeforeUnmount, ref, watch, type Ref } from "vue";
import type { LinkDoctype } from "../../modules/masters/definitions";
import { optionsByIds, searchOptions, type MasterOption } from "../../modules/masters/masters.api";

// Server search for a link field (same rules as the classic desk's AppLinkField): type to search the linked
// doctype a page at a time, `pick` narrows what may be chosen, the saved value is read by id so its name shows,
// and a value that is a name rather than an id (a default like "Products") becomes that row's id.
const PAGE = 50;
const ENOUGH = 20;
const MAX_PAGES = 5;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useLinkSearch(opts: {
	doctype: () => LinkDoctype;
	model: Ref<string>;
	pick?: (option: MasterOption) => boolean;
}) {
	const query = ref("");
	const open = ref(false);
	const searching = ref(false);
	const results = ref<MasterOption[]>([]);
	const selected = ref<MasterOption | null>(null);
	const more = ref(false);
	let scanned = 0;
	let latestSearch = 0;
	let latestResolve = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const term = computed(() => (query.value === selected.value?.name ? "" : query.value.trim()));

	async function resolve(value: string) {
		const request = ++latestResolve;
		if (!value) {
			selected.value = null;
			return;
		}
		if (selected.value?.id === value) return;
		let found: MasterOption | undefined;
		try {
			found = UUID.test(value) ? (await optionsByIds(opts.doctype(), [value]))[0] : undefined;
			if (!found && !UUID.test(value)) {
				found = (await searchOptions(opts.doctype(), { q: value })).find((option) => option.name === value);
			}
		} catch {
			found = undefined;
		}
		if (request !== latestResolve) return;
		selected.value = found ?? { id: value, name: value };
		if (found && found.id !== value) opts.model.value = found.id;
	}

	async function search(append = false) {
		const request = ++latestSearch;
		if (!append) searching.value = true;
		const found = append ? [...results.value] : [];
		const start = found.length;
		let offset = append ? scanned : 0;
		let hasMore = true;
		try {
			for (let page = 0; page < MAX_PAGES && hasMore && found.length - start < ENOUGH; page++) {
				const rows = await searchOptions(opts.doctype(), { q: term.value, offset, limit: PAGE });
				if (request !== latestSearch) return;
				offset += rows.length;
				hasMore = rows.length === PAGE;
				found.push(...rows.filter((option) => opts.pick?.(option) ?? true));
			}
			results.value = found;
			scanned = offset;
			more.value = hasMore;
		} catch {
			if (request === latestSearch) {
				results.value = [];
				more.value = false;
			}
		} finally {
			if (request === latestSearch) searching.value = false;
		}
	}

	watch(
		[opts.doctype, opts.model],
		([doctype], previous) => {
			if (previous && previous[0] !== doctype) {
				results.value = [];
				selected.value = null;
			}
			void resolve(opts.model.value);
		},
		{ immediate: true },
	);
	watch(open, (isOpen) => {
		clearTimeout(timer);
		if (isOpen) void search();
	});
	watch(term, () => {
		if (!open.value) return;
		clearTimeout(timer);
		timer = setTimeout(() => void search(), 250);
	});
	onBeforeUnmount(() => clearTimeout(timer));

	const options = computed(() => {
		const rows = [...results.value];
		if (selected.value && !rows.some((option) => option.id === selected.value?.id))
			rows.unshift(selected.value);
		return rows;
	});

	function choose(id: string) {
		selected.value = results.value.find((option) => option.id === id) ?? (id ? selected.value : null);
		opts.model.value = id;
	}

	return { query, open, searching, options, more, selected, term, search, choose };
}
