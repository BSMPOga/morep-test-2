import { reactive } from "vue";
import type { Router } from "vue-router";
import { jobOfPath } from "../shell/nav";

// Where the page header's back link goes: the page the user came from, else the menu page this one sits under.
const stack = reactive<{ path: string; title: string }[]>([]);

export function trackBack(router: Router) {
	router.afterEach((to, from, failure) => {
		if (failure || !from.matched.length || to.path === from.path) return;
		// A saved new record replaces its /new page; going back there would start another.
		if (/\/(new|edit)$/.test(from.path)) return;
		const top = stack[stack.length - 1];
		if (top?.path === to.fullPath) stack.pop();
		else {
			stack.push({ path: from.fullPath, title: String(from.meta.title ?? "") });
			if (stack.length > 50) stack.shift();
		}
	});
}

// No back link on a menu page itself (or Home); deeper pages always get one.
export function backFor(path: string): { to: string; label: string } | null {
	const job = jobOfPath(path);
	if (!path.startsWith("/app/") || path === "/app/home" || job?.to === path) return null;
	const top = stack[stack.length - 1];
	if (top) return { to: top.path, label: top.title ? `Back to ${top.title.toLowerCase()}` : "Back" };
	if (job) return { to: job.to, label: `Back to ${job.label.toLowerCase()}` };
	const parent = path.split("/").slice(0, -1).join("/");
	return parent.split("/").length > 2 ? { to: parent, label: "Back" } : null;
}
