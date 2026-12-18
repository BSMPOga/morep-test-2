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
	{ path: "settings/users", component: () => import("./UserList.vue"), meta: { title: "Users" } },
	{ path: "settings/users/new", component: () => import("./UserEdit.vue"), meta: { title: "Add a user" } },
	{ path: "settings/users/:id", component: () => import("./UserEdit.vue"), meta: { title: "User" } },
	{ path: "settings/roles", component: () => import("./RoleList.vue"), meta: { title: "Roles" } },
	{ path: "settings/roles/new", component: () => import("./RoleEdit.vue"), meta: { title: "Define a role" } },
	{ path: "settings/roles/:id", component: () => import("./RoleEdit.vue"), meta: { title: "Role" } },
	{
		path: "settings/role-permissions",
		component: () => import("./RolePermissions.vue"),
		meta: { title: "Role permissions" },
	},
	{
		path: "settings/preferences",
		component: () => import("./Preferences.vue"),
		meta: { title: "Preferences" },
	},
	{
		path: "settings/customize-form",
		component: () => import("./CustomizeForm.vue"),
		meta: { title: "Customize form" },
	},
	{
		path: "settings/custom-documents",
		component: () => import("./CustomDocuments.vue"),
		meta: { title: "Custom documents" },
	},
	{
		path: "settings/custom-documents/:slug",
		component: () => import("./CustomDocumentList.vue"),
		meta: { title: "Custom documents" },
	},
	{
		path: "settings/custom-documents/:slug/:name",
		component: () => import("./CustomDocumentForm.vue"),
		meta: { title: "Custom document" },
	},
	{
		path: "settings/data-import",
		component: () => import("./DataImport.vue"),
		meta: { title: "Data import" },
	},
	{
		path: "settings/setup-records",
		component: () => import("./SetupRecords.vue"),
		meta: { title: "Setup records" },
	},
];
