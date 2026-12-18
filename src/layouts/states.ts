import { computed, nextTick, ref, shallowRef } from "vue";
import { ApiError, type FieldError } from "../api/client";
import { errorLines } from "../shared/errors";

// The standard screen states of the design (D-22, PT-03…PT-10, PT-19): default, empty, loading, partially filled,
// validation error, blocked by rule, waiting on someone, success, offline queued — plus denied and not available.
// How an API answer maps onto them:
//   422 → validation (each field error under its field, PT-04)   400 → blocked by a business rule (PT-03 banner)
//   403 → denied   404 → not found (empty)   network down → offline   other → system error with a reference (PT-19)
export type ScreenState =
	| "default"
	| "empty"
	| "loading"
	| "partial"
	| "validation"
	| "blocked"
	| "waiting"
	| "success"
	| "offline"
	| "denied"
	| "unavailable"
	| "error";
export const STANDARD_STATES: ScreenState[] = [
	"default",
	"empty",
	"loading",
	"partial",
	"validation",
	"blocked",
	"waiting",
	"success",
	"offline",
];

export interface Failure {
	state: ScreenState;
	message: string;
	fieldErrors: FieldError[];
	reference?: string;
	// Each problem with where it is ("Taxes, row 1 · Reference Row #: Enter a number"), shown in the banner.
	details?: string[];
}

// The API sends no request id yet (api-gaps.md), so a system error gets a reference made here for support to quote.
export function newReference(now = Date.now()): string {
	return `MRP-${now.toString(36).toUpperCase().slice(-6)}`;
}

export function toFailure(cause: unknown): Failure {
	if (cause instanceof ApiError) {
		if (cause.status === 422)
			return {
				state: "validation",
				message: cause.fieldErrors.length ? "Fix these and try again:" : cause.message,
				fieldErrors: cause.fieldErrors,
				details: errorLines(cause.fieldErrors),
			};
		if (cause.status === 400) return { state: "blocked", message: cause.message, fieldErrors: [] };
		if (cause.status === 403) return { state: "denied", message: cause.message, fieldErrors: [] };
		if (cause.status === 404) return { state: "empty", message: cause.message, fieldErrors: [] };
		return {
			state: "error",
			message: "Something went wrong on our side.",
			fieldErrors: [],
			reference: newReference(),
		};
	}
	if (typeof navigator !== "undefined" && navigator.onLine === false) {
		return { state: "offline", message: "You are offline.", fieldErrors: [] };
	}
	// Not an API answer: a network failure or a bug in the screen. Logged so the cause can be found.
	console.error(cause);
	return { state: "error", message: "We could not reach Morep.", fieldErrors: [], reference: newReference() };
}

// Load what a screen shows. `state` is loading, then default/empty, or the failure's state.
export function useLoad<T>(load: () => Promise<T>, isEmpty: (value: T) => boolean = () => false) {
	const data = shallowRef<T | null>(null);
	const failure = ref<Failure | null>(null);
	const loading = ref(false);
	async function reload() {
		loading.value = true;
		failure.value = null;
		try {
			data.value = await load();
		} catch (cause) {
			failure.value = toFailure(cause);
		} finally {
			loading.value = false;
		}
	}
	const state = computed<ScreenState>(() => {
		if (loading.value && data.value === null) return "loading";
		if (failure.value) return failure.value.state;
		if (data.value !== null && isEmpty(data.value)) return "empty";
		return "default";
	});
	return { data, failure, loading, state, reload };
}

// Run an action (save, submit, approve). Field errors are kept by field for MField's `error`; a rule block is
// kept for the PT-03 banner; success is reported to the caller.
export function useAction<A extends unknown[], R>(action: (...args: A) => Promise<R>) {
	const pending = ref(false);
	const failure = ref<Failure | null>(null);
	const fieldError = (field: string) =>
		failure.value?.fieldErrors.find((e) => e.field === field || e.field.endsWith(`.${field}`))?.message;
	async function run(...args: A): Promise<R | undefined> {
		pending.value = true;
		failure.value = null;
		try {
			return await action(...args);
		} catch (cause) {
			failure.value = toFailure(cause);
			return undefined;
		} finally {
			pending.value = false;
		}
	}
	return { pending, failure, fieldError, run };
}

// After a refused save: every required field that is still empty says so, and the page moves to the first field to
// fix (or to the list of fixes when no field is marked).
export async function showFieldsToFix() {
	await nextTick();
	const main = document.querySelector("main") ?? document.body;
	main
		.querySelectorAll<HTMLElement>("[data-field]")
		.forEach((el) => el.dispatchEvent(new FocusEvent("focusout")));
	setTimeout(() => {
		const first =
			main.querySelector<HTMLElement>("[aria-invalid='true']") ??
			main.querySelector<HTMLElement>("[data-errors]");
		if (!first) return;
		first.scrollIntoView({ block: "center", behavior: "smooth" });
		if (first.matches("input, select, textarea")) first.focus({ preventScroll: true });
	}, 250);
}
