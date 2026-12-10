import type { RouteRecordRaw } from "vue-router";

// Stock operations: pick an order (O2C.2.1, PHONE.8.1), dispatch to the customer (O2C.2.2), inspect incoming goods
// (QA.1.1). QA.1.2 (raise a non-conformance) stays the "Not available yet" placeholder.
export const routes: RouteRecordRaw[] = [
	{
		path: "stock/pick/:id",
		component: () => import("./PickPage.vue"),
		meta: { title: "Pick an order" },
	},
	{
		path: "stock/dispatch/:id",
		component: () => import("./DispatchPage.vue"),
		meta: { title: "Dispatch to the customer" },
	},
	{
		path: "stock/quality/inspect",
		component: () => import("./InspectPage.vue"),
		meta: { title: "Inspect incoming goods" },
	},
];
