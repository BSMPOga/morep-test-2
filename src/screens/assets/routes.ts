import type { RouteRecordRaw } from "vue-router";

// Fixed assets (FA.*), maintenance (MNT.1) and the phone "fix and close a stop" (PHONE.7.2).
// The classic Assets records: setup masters (list, new, one by id) and documents (list, one by name), on the same
// definitions and API as the classic desk. Repairs keeps its create screen.
export const ASSETS_MASTERS = [
	{ path: "assets/categories", doctype: "Asset Category", title: "Asset categories" },
	{ path: "assets/maintenance-teams", doctype: "Asset Maintenance Team", title: "Maintenance teams" },
	// The plan for an asset: its recurring tasks, each opening a maintenance log when due.
	{
		path: "assets/maintenance-plans",
		doctype: "Asset Maintenance",
		title: "Maintenance plans",
		afterSave: "/app/assets/maintenance",
	},
	{ path: "assets/employees", doctype: "Employee", title: "Employees" },
] as const;

export const ASSETS_DOCUMENTS = [
	{
		path: "assets/build",
		doctype: "Asset Capitalization",
		title: "Build an asset",
		label: "Asset capitalization",
	},
	{
		path: "assets/repairs",
		doctype: "Asset Repair",
		title: "Repairs",
		label: "Asset repair",
		createPath: "/app/assets/repairs/new",
	},
	{ path: "assets/move", doctype: "Asset Movement", title: "Move or hand over", label: "Asset movement" },
	{
		path: "assets/revalue",
		doctype: "Asset Value Adjustment",
		title: "Revalue",
		label: "Asset value adjustment",
	},
	{
		path: "assets/maintenance-logs",
		doctype: "Asset Maintenance Log",
		title: "Maintenance logs",
		label: "Asset maintenance log",
		// A log belongs to a plan's task: New picks an open task and records the visit.
		createPath: "/app/assets/maintenance/visits/new",
	},
] as const;

const masterRoutes: RouteRecordRaw[] = ASSETS_MASTERS.flatMap((master) => {
	const { path, doctype, title } = master;
	const meta = {
		title,
		doctype,
		listPath: `/app/${path}`,
		...("afterSave" in master ? { afterSave: master.afterSave } : {}),
	};
	return [
		{ path, component: () => import("../../pages/masters/MasterList.vue"), meta },
		{ path: `${path}/new`, component: () => import("../../pages/masters/MasterForm.vue"), meta },
		{ path: `${path}/:id`, component: () => import("../../pages/masters/MasterForm.vue"), meta },
	];
});
const documentRoutes: RouteRecordRaw[] = ASSETS_DOCUMENTS.flatMap((document) => {
	const { path, doctype, title, label } = document;
	const meta = {
		title,
		documentLabel: label,
		doctype,
		listPath: `/app/${path}`,
		detailPath: `/app/${path}`,
		...("createPath" in document ? { createPath: document.createPath } : {}),
		...("createEnabled" in document ? { createEnabled: document.createEnabled } : {}),
	};
	return [
		{ path, component: () => import("../../pages/documents/AppDocumentList.vue"), meta },
		{ path: `${path}/:name`, component: () => import("../../pages/documents/AppDocumentForm.vue"), meta },
	];
});

export const routes: RouteRecordRaw[] = [
	{
		path: "assets/maintenance/plans/:id",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Asset maintenance", doctype: "Asset Maintenance", listPath: "/app/assets/maintenance" },
	},
	...masterRoutes,
	...documentRoutes,
	{ path: "assets", component: () => import("./AssetRegister.vue"), meta: { title: "Assets" } },
	{
		path: "assets/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Assets",
			documentLabel: "Asset",
			doctype: "Asset",
			listPath: "/app/assets",
			detailPath: "/app/assets",
		},
	},
	{
		path: "assets/locations",
		component: () => import("../../pages/masters/MasterList.vue"),
		meta: { title: "Locations", doctype: "Location", listPath: "/app/assets/locations" },
	},
	{
		path: "assets/locations/new",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Location", doctype: "Location", listPath: "/app/assets/locations" },
	},
	{
		path: "assets/locations/:id",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Location", doctype: "Location", listPath: "/app/assets/locations" },
	},
	{ path: "assets/new", component: () => import("./AssetNew.vue"), meta: { title: "Register an asset" } },
	{
		path: "assets/depreciation",
		component: () => import("./Depreciation.vue"),
		meta: { title: "Depreciation" },
	},
	{
		path: "assets/repairs/new",
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Repairs",
			doctype: "Asset Repair",
			documentLabel: "Asset repair",
			detailPath: "/app/assets/repairs",
		},
	},
	{ path: "assets/stops/:id", component: () => import("./StopFix.vue"), meta: { title: "Fix a stop" } },
	{
		path: "assets/:id/dispose",
		component: () => import("./AssetDispose.vue"),
		meta: { title: "Sell or scrap" },
	},
	{
		path: "assets/maintenance",
		component: () => import("./MaintenancePlan.vue"),
		meta: { title: "Maintenance" },
	},
	{
		path: "assets/maintenance/visits/new",
		component: () => import("./MaintenanceVisit.vue"),
		meta: { title: "Record a maintenance visit" },
	},
];
