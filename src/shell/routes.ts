import type { RouteRecordRaw } from "vue-router";
import { MODULES } from "./nav";
import { SCREEN_ROUTES } from "./screen-routes";
import { MASTERS } from "../modules/masters/definitions";
import { DOCTYPES } from "../modules/documents/doctypes";

// The /app routes. Each package adds its screens in src/screens/<package>/routes.ts (an exported `routes` array of
// paths under /app, e.g. "buying/purchase-orders/new"); they are picked up here, so packages never edit this file.
// Every menu job and every Figma screen route that no package claims yet opens the "Not available yet" screen.
const notAvailable = () => import("../layouts/NotAvailable.vue");

const packageModules = import.meta.glob<{ routes: RouteRecordRaw[] }>("../screens/*/routes.ts", {
	eager: true,
});
const claimed: RouteRecordRaw[] = Object.values(packageModules).flatMap((m) => m.routes);
const taken = new Set(claimed.map((r) => r.path));

const placeholders: RouteRecordRaw[] = [];
const add = (full: string) => {
	const path = full.replace(/^\/app\/?/, "");
	if (taken.has(path)) return;
	taken.add(path);
	placeholders.push({ path, component: notAvailable });
};
for (const module of MODULES) for (const group of module.groups) for (const job of group.jobs) add(job.to);
for (const route of Object.keys(SCREEN_ROUTES)) add(route);
for (const extra of ["/app/help", "/app/home/preferences", "/app/home/delegation", "/app/home/access"])
	add(extra);

// /app/r/<doctype>/<name>: a record by doctype and name (IA.5). Until a job screen owns the doctype it opens in the
// classic desk.
const recordRoute: RouteRecordRaw = {
	path: "r/:doctype/:name",
	redirect: (to) => {
		const doctype = String(to.params.doctype);
		const name = String(to.params.name);
		const master = MASTERS.find((m) => m.doctype === doctype);
		if (master) return `${master.path}/${encodeURIComponent(name)}`;
		const document = DOCTYPES.find((d) => d.doctype === doctype);
		if (document) return `${document.path}/${encodeURIComponent(name)}`;
		return "/app/home";
	},
};

export const appRoutes: RouteRecordRaw[] = [
	{ path: "", redirect: "/app/home" },
	...claimed,
	recordRoute,
	{
		path: "dev/components",
		component: () => import("../screens/dev/ComponentsPage.vue"),
		meta: { title: "Components" },
	},
	{
		path: "dev/patterns",
		component: () => import("../screens/dev/PatternsPage.vue"),
		meta: { title: "Patterns" },
	},
	...placeholders,
	{ path: ":pathMatch(.*)*", component: notAvailable, meta: { title: "Page not found", notFound: true } },
];
