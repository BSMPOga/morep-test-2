import type { RouteRecordRaw } from "vue-router";

// Fixed assets (FA.*), maintenance (MNT.1) and the phone "fix and close a stop" (PHONE.7.2).
export const routes: RouteRecordRaw[] = [
	{ path: "assets", component: () => import("./AssetRegister.vue"), meta: { title: "Assets" } },
	{
		path: "assets/:id",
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
		component: () => import("./RepairNew.vue"),
		meta: { title: "Log a repair" },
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
