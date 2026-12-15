import type { RouteRecordRaw } from "vue-router";

// Projects package: run a project, approve time, bill, approve expense claims, and the phone time and expense jobs.
export const routes: RouteRecordRaw[] = [
	{
		path: "projects",
		component: () => import("../../pages/masters/MasterList.vue"),
		meta: { title: "Projects", doctype: "Project", listPath: "/app/projects" },
	},
	{
		path: "projects/new",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Project", doctype: "Project", listPath: "/app/projects" },
	},
	{
		path: "projects/:id/edit",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Project", doctype: "Project", listPath: "/app/projects" },
	},
	{
		path: "projects/:id",
		component: () => import("./ProjectCockpit.vue"),
		meta: { title: "Project" },
	},
	{
		path: "projects/time/approve",
		component: () => import("./TimeApprove.vue"),
		meta: { title: "Time" },
	},
	{
		path: "projects/:id/bill",
		component: () => import("./ProjectBill.vue"),
		meta: { title: "Bill a project" },
	},
	{
		path: "projects/expense-claims",
		component: () => import("./ExpenseClaims.vue"),
		meta: { title: "Expense claims" },
	},
	{
		path: "projects/expense-claims/new",
		component: () => import("./ExpenseNew.vue"),
		meta: { title: "New expense" },
	},
	{
		path: "projects/time/new",
		component: () => import("./TimeLog.vue"),
		meta: { title: "Time" },
	},
];
