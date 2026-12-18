import type { RouteRecordRaw } from "vue-router";
import { PROJECTS_REPORTS } from "../../modules/projects/reports";

// Projects package: run a project, approve time, bill, approve expense claims, and the phone time and expense jobs.
// The classic Projects records: setup masters (list, new, one by id), documents (list, one by name) and reports,
// on the same definitions and API as the classic desk. Time is the Timesheet list; its create button opens the
// time entry screen.
export const PROJECTS_MASTERS = [
	{ path: "projects/task-list", doctype: "Task", title: "Tasks" },
	{ path: "projects/updates", doctype: "Project Update", title: "Project updates" },
	{ path: "projects/types", doctype: "Project Type", title: "Project types" },
	{ path: "projects/templates", doctype: "Project Template", title: "Project templates" },
	{ path: "projects/task-types", doctype: "Task Type", title: "Task types" },
	{ path: "projects/activity-types", doctype: "Activity Type", title: "Activity types" },
	{ path: "projects/activity-costs", doctype: "Activity Cost", title: "Activity costs" },
	{ path: "projects/expense-claim-types", doctype: "Expense Claim Type", title: "Expense claim types" },
] as const;

export const PROJECTS_DOCUMENTS = [
	{
		path: "projects/time",
		doctype: "Timesheet",
		title: "Time",
		label: "Timesheet",
		createPath: "/app/projects/time/new",
	},
	{ path: "projects/salary-slips", doctype: "Salary Slip", title: "Salary slips", label: "Salary slip" },
] as const;

const masterRoutes: RouteRecordRaw[] = PROJECTS_MASTERS.flatMap(({ path, doctype, title }) => {
	const meta = { title, doctype, listPath: `/app/${path}` };
	return [
		{ path, component: () => import("../../pages/masters/MasterList.vue"), meta },
		{ path: `${path}/new`, component: () => import("../../pages/masters/MasterForm.vue"), meta },
		{ path: `${path}/:id`, component: () => import("../../pages/masters/MasterForm.vue"), meta },
	];
});
const documentRoutes: RouteRecordRaw[] = PROJECTS_DOCUMENTS.flatMap((document) => {
	const { path, doctype, title, label } = document;
	const meta = {
		title,
		documentLabel: label,
		doctype,
		listPath: `/app/${path}`,
		detailPath: `/app/${path}`,
		...("createPath" in document ? { createPath: document.createPath } : {}),
	};
	return [
		{ path, component: () => import("../../pages/documents/AppDocumentList.vue"), meta },
		{ path: `${path}/:name`, component: () => import("../../pages/documents/AppDocumentForm.vue"), meta },
	];
});
const reportRoutes: RouteRecordRaw[] = PROJECTS_REPORTS.map(({ slug, title }) => ({
	path: `projects/reports/${slug}`,
	component: () => import("../reports/ReportRun.vue"),
	meta: { title, report: slug, reportTitle: title },
}));

export const routes: RouteRecordRaw[] = [
	{
		path: "projects/expense-claims/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Expense claims",
			documentLabel: "Expense claim",
			doctype: "Expense Claim",
			listPath: "/app/projects/expense-claims",
			detailPath: "/app/projects/expense-claims",
		},
	},
	{
		path: "projects/gantt",
		component: () => import("./ProjectBoard.vue"),
		meta: { title: "Project Gantt", view: "gantt" },
	},
	{
		path: "projects/kanban",
		component: () => import("./ProjectBoard.vue"),
		meta: { title: "Task Kanban", view: "kanban" },
	},
	...masterRoutes,
	...documentRoutes,
	...reportRoutes,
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
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Expense claims",
			doctype: "Expense Claim",
			documentLabel: "Expense claim",
			detailPath: "/app/projects/expense-claims",
		},
	},
	{
		path: "projects/time/new",
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Timesheets",
			doctype: "Timesheet",
			documentLabel: "Timesheet",
			detailPath: "/app/projects/time",
		},
	},
];
