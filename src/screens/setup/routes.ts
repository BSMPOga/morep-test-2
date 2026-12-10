import type { RouteRecordRaw } from "vue-router";

// Setup package. Built: SET.1.1, SET.2.1, SET.4.2, SET.5.1. SET.2.2, SET.3.1, SET.3.2 and SET.4.1 are red and keep
// the "Not available yet" placeholder (no route here).
export const routes: RouteRecordRaw[] = [
	{
		path: "settings/company",
		component: () => import("./CompanySetup.vue"),
		meta: { title: "Company setup" },
	},
	{
		path: "settings/people",
		component: () => import("./PeopleAndRoles.vue"),
		meta: { title: "People and roles" },
	},
	{
		path: "settings/modules",
		component: () => import("./ModuleSettings.vue"),
		meta: { title: "Module settings" },
	},
	{
		path: "settings/setup-records",
		component: () => import("./SetupRecords.vue"),
		meta: { title: "Setup records" },
	},
];
