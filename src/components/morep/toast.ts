import { ref } from "vue";

// Proposed "Toast" (D-28): a short confirmation after an action, with Undo where the action can be undone.
export interface ToastMessage {
	id: number;
	text: string;
	tone: "info" | "success" | "danger";
	undo?: () => void;
}
export const toasts = ref<ToastMessage[]>([]);
let next = 1;

export function showToast(
	text: string,
	options: { tone?: ToastMessage["tone"]; undo?: () => void; timeout?: number } = {},
) {
	const id = next++;
	toasts.value = [...toasts.value, { id, text, tone: options.tone ?? "success", undo: options.undo }];
	setTimeout(() => dismissToast(id), options.timeout ?? 6000);
	return id;
}

export function dismissToast(id: number) {
	toasts.value = toasts.value.filter((t) => t.id !== id);
}
