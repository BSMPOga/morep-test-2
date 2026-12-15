import { onBeforeUnmount, ref } from "vue";

// Shell breakpoints (IA.5): ≥1440 rail + menu + content · 1280–1439 folded rail · 1024–1279 tablet with flyout
// and top-bar company switcher · 768–1023 folded shell · <768 phone.
export type ShellMode = "desktop" | "folded" | "tablet" | "phone";
export function modeFor(width: number): ShellMode {
	if (width >= 1440) return "desktop";
	if (width >= 1024 && width < 1280) return "tablet";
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
