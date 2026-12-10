import type { RouteRecordRaw } from "vue-router";

// Manufacturing package: Production plan, work orders, shop floor, subcontracting, BOMs, job cards and stops
// (Figma pages 12 and 18). Paths are relative to /app.
export const routes: RouteRecordRaw[] = [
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
