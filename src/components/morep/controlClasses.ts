// Shared look of every Morep input box (Figma "Field" → Input): 40 px (48 px for scan/touch), 6 px radius,
// line-strong border; focus and error draw a 2 px border (1 px border + 1 px ring); disabled is surface-100 with a lock.
export function controlClasses(state: { invalid?: boolean; disabled?: boolean; touch?: boolean }): string[] {
	return [
		"flex w-full items-center gap-2 rounded-sm border px-2 text-body",
		state.touch ? "h-touch" : "h-control",
		state.disabled
			? "border-line bg-surface-100 text-muted"
			: state.invalid
				? "border-danger bg-surface-0 text-ink ring-1 ring-danger"
				: "border-line-strong bg-surface-0 text-ink focus-within:border-brand focus-within:ring-1 focus-within:ring-brand",
	];
}

/** The native control inside the box: no border or outline of its own. */
export const innerControl =
	"min-w-0 flex-1 bg-transparent p-0 text-body text-inherit placeholder:text-muted border-0 focus:outline-none focus:ring-0 disabled:cursor-not-allowed";
