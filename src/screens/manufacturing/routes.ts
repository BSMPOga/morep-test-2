import type { RouteRecordRaw } from "vue-router";

// Manufacturing package: Production plan, work orders, shop floor, subcontracting, BOMs, job cards and stops
// (Figma pages 12 and 18). Paths are relative to /app.
export const routes: RouteRecordRaw[] = [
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
		component: () => import("./BomPage.vue"),
		meta: { title: "Define how a product is made" },
	},
	{
		path: "production/boms/:id",
		component: () => import("./BomPage.vue"),
		meta: { title: "Bill of materials" },
	},
	{
		path: "production/job-cards/:id",
		component: () => import("./JobCardPage.vue"),
		meta: { title: "Record output on a job" },
	},
	{
		path: "production/stops/new",
		component: () => import("./StopReport.vue"),
		meta: { title: "Report a stop" },
	},
];
