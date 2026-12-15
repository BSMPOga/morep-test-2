import type { RouteRecordRaw } from "vue-router";

export const routes: RouteRecordRaw[] = [
	{
		path: "sales/customers",
		component: () => import("../../pages/masters/MasterList.vue"),
		meta: { title: "Customers", doctype: "Customer", listPath: "/app/sales/customers" },
	},
	{
		path: "sales/customers/new",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Customers", doctype: "Customer", listPath: "/app/sales/customers" },
	},
	{
		path: "sales/customers/:id",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Customers", doctype: "Customer", listPath: "/app/sales/customers" },
	},
	{
		path: "sales/pricing-rules",
		component: () => import("../../pages/masters/MasterList.vue"),
		meta: { title: "Pricing rules", doctype: "Pricing Rule", listPath: "/app/sales/pricing-rules" },
	},
	{
		path: "sales/pricing-rules/new",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Pricing rules", doctype: "Pricing Rule", listPath: "/app/sales/pricing-rules" },
	},
	{
		path: "sales/pricing-rules/:id",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Pricing rules", doctype: "Pricing Rule", listPath: "/app/sales/pricing-rules" },
	},
	{
		path: "sales/quotes",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Quotes",
			documentLabel: "Quotation",
			doctype: "Quotation",
			listPath: "/app/sales/quotes",
			detailPath: "/app/sales/quotes",
			createPath: "/app/sales/quotes/new",
		},
	},
	{
		path: "sales/quotes/new",
		component: () => import("./QuoteNew.vue"),
		meta: { title: "Quotes" },
	},
	{
		path: "sales/quotes/:id",
		component: () => import("./QuoteNew.vue"),
		meta: { title: "Quotes" },
	},
	{
		path: "sales/orders",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Sales orders",
			documentLabel: "Sales Order",
			doctype: "Sales Order",
			listPath: "/app/sales/orders",
			detailPath: "/app/sales/orders",
			createPath: "/app/sales/orders/new",
		},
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
