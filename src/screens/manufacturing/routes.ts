import type { RouteRecordRaw } from "vue-router";
import { MANUFACTURING_REPORTS } from "../../modules/manufacturing/reports";

// Manufacturing package: Production plan, work orders, shop floor, subcontracting, BOMs, job cards and stops
// (Figma pages 12 and 18). Paths are relative to /app.
// The classic Manufacturing records with no job screen of their own: setup masters (list, new, one by id),
// documents (list, one by name) and reports, on the same definitions and API as the classic desk.
export const MANUFACTURING_MASTERS = [
	{ path: "production/workstation-types", doctype: "Workstation Type", title: "Workstation types" },
	{ path: "production/operations", doctype: "Operation", title: "Operations" },
	{ path: "production/plant-floors", doctype: "Plant Floor", title: "Plant floors" },
	{ path: "production/downtime", doctype: "Downtime Entry", title: "Downtime entries" },
	{ path: "production/item-alternatives", doctype: "Item Alternative", title: "Item alternatives" },
] as const;

export const MANUFACTURING_DOCUMENTS = [
	{
		path: "production/subcontracting-orders",
		doctype: "Subcontracting Order",
		title: "Subcontracting orders",
		label: "Subcontracting order",
	},
	{
		path: "production/subcontracting-receipts",
		doctype: "Subcontracting Receipt",
		title: "Subcontracting receipts",
		label: "Subcontracting receipt",
	},
	{
		path: "production/blanket-orders",
		doctype: "Blanket Order",
		title: "Blanket orders",
		label: "Blanket order",
	},
	{
		path: "production/material-requests",
		doctype: "Material Request",
		title: "Material requests",
		label: "Material request",
	},
	{
		path: "production/plans",
		doctype: "Production Plan",
		title: "Production plans",
		label: "Production plan",
	},
	{
		path: "production/sales-forecasts",
		doctype: "Sales Forecast",
		title: "Sales forecasts",
		label: "Sales forecast",
	},
	{
		path: "production/master-schedules",
		doctype: "Master Production Schedule",
		title: "Master production schedules",
		label: "Master production schedule",
	},
] as const;

const masterRoutes: RouteRecordRaw[] = MANUFACTURING_MASTERS.flatMap(({ path, doctype, title }) => {
	const meta = { title, doctype, listPath: `/app/${path}` };
	return [
		{ path, component: () => import("../../pages/masters/MasterList.vue"), meta },
		{ path: `${path}/new`, component: () => import("../../pages/masters/MasterForm.vue"), meta },
		{ path: `${path}/:id`, component: () => import("../../pages/masters/MasterForm.vue"), meta },
	];
});
const documentRoutes: RouteRecordRaw[] = MANUFACTURING_DOCUMENTS.flatMap(
	({ path, doctype, title, label }) => {
		const meta = {
			title,
			documentLabel: label,
			doctype,
			listPath: `/app/${path}`,
			detailPath: `/app/${path}`,
		};
		return [
			{ path, component: () => import("../../pages/documents/AppDocumentList.vue"), meta },
			{ path: `${path}/:name`, component: () => import("../../pages/documents/AppDocumentForm.vue"), meta },
		];
	},
);
const reportRoutes: RouteRecordRaw[] = MANUFACTURING_REPORTS.map(({ slug, title }) => ({
	path: `production/reports/${slug}`,
	component: () => import("../reports/ReportRun.vue"),
	meta: { title, report: slug, reportTitle: title },
}));

export const routes: RouteRecordRaw[] = [
	{
		path: "production/boms/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Bills of material",
			documentLabel: "BOM",
			doctype: "BOM",
			listPath: "/app/production/boms",
			detailPath: "/app/production/boms",
		},
	},
	{
		path: "production/bom-update-tool",
		component: () => import("./BomUpdate.vue"),
		meta: { title: "BOM update tool" },
	},
	...masterRoutes,
	...documentRoutes,
	...reportRoutes,
	{
		path: "production/work-orders",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Work orders",
			documentLabel: "Work Order",
			doctype: "Work Order",
			listPath: "/app/production/work-orders",
			detailPath: "/app/production/work-orders",
		},
	},
	{
		path: "production/work-orders/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Work orders",
			documentLabel: "Work Order",
			doctype: "Work Order",
			listPath: "/app/production/work-orders",
			detailPath: "/app/production/work-orders",
		},
	},
	{
		path: "production/job-cards",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Job cards",
			documentLabel: "Job Card",
			doctype: "Job Card",
			listPath: "/app/production/job-cards",
			detailPath: "/app/production/job-card-details",
			createEnabled: false,
		},
	},
	{
		path: "production/job-card-details/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Job cards",
			documentLabel: "Job Card",
			doctype: "Job Card",
			listPath: "/app/production/job-cards",
			detailPath: "/app/production/job-card-details",
		},
	},
	{
		path: "production/boms",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Bills of material",
			documentLabel: "BOM",
			doctype: "BOM",
			listPath: "/app/production/boms",
			detailPath: "/app/production/boms",
			createPath: "/app/production/boms/new",
		},
	},
	{
		path: "production/routings",
		component: () => import("../../pages/masters/MasterList.vue"),
		meta: { title: "Routings", doctype: "Routing", listPath: "/app/production/routings" },
	},
	{
		path: "production/routings/new",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Routing", doctype: "Routing", listPath: "/app/production/routings" },
	},
	{
		path: "production/routings/:id",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Routing", doctype: "Routing", listPath: "/app/production/routings" },
	},
	{
		path: "production/workstations",
		component: () => import("../../pages/masters/MasterList.vue"),
		meta: { title: "Workstations", doctype: "Workstation", listPath: "/app/production/workstations" },
	},
	{
		path: "production/workstations/new",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Workstation", doctype: "Workstation", listPath: "/app/production/workstations" },
	},
	{
		path: "production/workstations/:id",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Workstation", doctype: "Workstation", listPath: "/app/production/workstations" },
	},
	{
		path: "production/plan",
		component: () => import("./PlanPage.vue"),
		meta: { title: "Production schedule" },
	},
	{
		path: "production/work-orders/:id/release",
		component: () => import("./WorkOrderRelease.vue"),
		meta: { title: "Release a work order" },
	},
	{
		path: "production/shop-floor",
		component: () => import("./ShopFloor.vue"),
		meta: { title: "Shop floor" },
	},
	{
		path: "production/work-orders/:id/finish",
		component: () => import("./WorkOrderFinish.vue"),
		meta: { title: "Finish a work order" },
	},
	{
		path: "production/subcontracting/send",
		component: () => import("./SubcontractSend.vue"),
		meta: { title: "Send work to a subcontractor" },
	},
	{
		path: "production/subcontracting/receive",
		component: () => import("./SubcontractReceive.vue"),
		meta: { title: "Receive from the subcontractor" },
	},
	{
		path: "production/boms/new",
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Bills of material",
			doctype: "BOM",
			documentLabel: "BOM",
			detailPath: "/app/production/boms",
		},
	},

	{
		path: "production/job-cards/:id",
		component: () => import("./JobCardPage.vue"),
		meta: { title: "Record output on a job" },
	},
	{ path: "production/stops/new", redirect: "/app/production/downtime/new" },
];
