import type { RouteRecordRaw } from "vue-router";

// REP.1.1 and REP.1.2. REP.1.3 (/reports/ask) stays the "Not available yet" placeholder (red).
export const routes: RouteRecordRaw[] = [
	{ path: "reports", component: () => import("./ReportsFind.vue"), meta: { title: "Reports" } },
	{
		path: "reports/builder",
		component: () => import("./ReportBuilder.vue"),
		meta: { title: "Report builder" },
	},
	{ path: "reports/saved", component: () => import("./SavedReports.vue"), meta: { title: "Saved reports" } },
	{ path: "reports/:slug", component: () => import("./ReportRun.vue"), meta: { title: "Report" } },
];
