import type { RouteRecordRaw } from "vue-router";

export const routes: RouteRecordRaw[] = [
	{
		path: "sales/quotes/new",
		component: () => import("./QuoteNew.vue"),
		meta: { title: "Quotes" },
	},
	{
		path: "sales/orders/new",
		component: () => import("./OrderNew.vue"),
		meta: { title: "Sales orders" },
	},
	{
		path: "sales/orders/:id",
		component: () => import("./OrderConfirmed.vue"),
		meta: { title: "Sales orders" },
	},
	{
		path: "sales/ready-to-invoice",
		component: () => import("./ReadyToInvoice.vue"),
		meta: { title: "Customer invoices" },
	},
	{
		path: "sales/invoices/new",
		component: () => import("./InvoiceNew.vue"),
		meta: { title: "Customer invoices" },
	},
	{
		path: "sales/returns/new",
		component: () => import("./ReturnNew.vue"),
		meta: { title: "Returns and credits" },
	},
	{
		path: "sales/credits/:id",
		component: () => import("./CreditIssued.vue"),
		meta: { title: "Returns and credits" },
	},
];
