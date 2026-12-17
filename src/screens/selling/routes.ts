import type { RouteRecordRaw } from "vue-router";

// Sales invoices: the classic list; its create button opens the invoice screen.
const invoices = {
	title: "Sales invoices",
	documentLabel: "Sales invoice",
	doctype: "Sales Invoice",
	listPath: "/app/sales/invoices",
	detailPath: "/app/sales/invoices",
	createPath: "/app/sales/invoices/new",
};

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
		path: "sales/invoices",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: invoices,
	},
	{
		path: "sales/invoices/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: invoices,
	},
	// Customer groups (a tree, as on the classic desk): list, add, and one group by id.
	...["sales/customer-groups", "sales/customer-groups/new", "sales/customer-groups/:id"].map(
		(path, index) => ({
			path,
			component: index
				? () => import("../../pages/masters/MasterForm.vue")
				: () => import("../../pages/masters/MasterList.vue"),
			meta: { title: "Customer groups", doctype: "Customer Group", listPath: "/app/sales/customer-groups" },
		}),
	),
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
