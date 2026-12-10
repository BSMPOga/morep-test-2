import { onBeforeUnmount, ref } from "vue";

// Shell breakpoints (IA.5): ≥1440 rail + menu + content · 1024–1439 rail + flyout menu (tablet 1180: touch
// targets 48 px) · <768 phone: top bar + tab bar. 768–1023 is treated as the folded shell.
export type ShellMode = "desktop" | "folded" | "phone";
export function modeFor(width: number): ShellMode {
	if (width >= 1440) return "desktop";
	if (width >= 768) return "folded";
	return "phone";
}
export function useShellMode() {
	const mode = ref<ShellMode>(modeFor(typeof window === "undefined" ? 1440 : window.innerWidth));
	const update = () => (mode.value = modeFor(window.innerWidth));
	if (typeof window !== "undefined") window.addEventListener("resize", update);
	onBeforeUnmount(() => window.removeEventListener("resize", update));
	return mode;
}
