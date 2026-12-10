import type { RouteRecordRaw } from "vue-router";

// Buying package: P2P.1.1, P2P.2.1–2.4, P2P.7.2, PHONE.3.1–3.2. The approve-a-request, request-approved and
// supplier-bank-change screens (red) keep the "Not available yet" placeholder.
export const routes: RouteRecordRaw[] = [
	{
		path: "buying/requests/new",
		component: () => import("./RequestNew.vue"),
		meta: { title: "Ask to buy something" },
	},
	{ path: "home/my-requests", component: () => import("./MyRequests.vue"), meta: { title: "My requests" } },
	{
		path: "buying/ready-to-order",
		component: () => import("./ReadyToOrder.vue"),
		meta: { title: "Ready to order" },
	},
	{
		path: "buying/supplier-quotes/compare",
		component: () => import("./QuotesCompare.vue"),
		meta: { title: "Compare supplier quotes" },
	},
	{
		path: "buying/purchase-orders/new",
		component: () => import("./PurchaseOrderNew.vue"),
		meta: { title: "Create a purchase order" },
	},
	{
		path: "buying/purchase-orders/:id",
		component: () => import("./PurchaseOrderDetail.vue"),
		meta: { title: "Purchase order" },
	},
	{
		path: "buying/supplier-credits/new",
		component: () => import("./SupplierCreditNew.vue"),
		meta: { title: "Book the supplier credit" },
	},
];
