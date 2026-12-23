import type { RouteRecordRaw } from "vue-router";

// Buying screens use the document and master APIs already available to this frontend.
export const routes: RouteRecordRaw[] = [
	{
		path: "buying/purchase-orders/:name/edit",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Purchase orders",
			documentLabel: "Purchase order",
			doctype: "Purchase Order",
			listPath: "/app/buying/purchase-orders",
			detailPath: "/app/buying/purchase-orders",
			// Submitted or approved: the order's page (Receive goods, Create supplier invoice, progress).
			submittedPath: "/app/buying/purchase-orders",
		},
	},
	{
		path: "buying/requests",
		component: () => import("./MyRequests.vue"),
		meta: { title: "Purchase requests" },
	},
	{
		path: "buying/requests/new",
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Requests",
			doctype: "Material Request",
			documentLabel: "Material request",
			detailPath: "/app/buying/request-details",
		},
	},
	{
		path: "buying/requests/:id/approve",
		component: () => import("./RequestApprove.vue"),
		meta: { title: "Approve purchase request" },
	},
	{
		path: "buying/requests/:id",
		component: () => import("./RequestApproved.vue"),
		meta: { title: "Request approved" },
	},
	// One request on the classic Material Request fields, until the designed request screens (P2P.1.3, P2P.1.2) land.
	{
		path: "buying/request-details/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Requests",
			documentLabel: "Request",
			doctype: "Material Request",
			listPath: "/app/buying/requests",
			detailPath: "/app/buying/request-details",
		},
	},
	{ path: "home/my-requests", component: () => import("./MyRequests.vue"), meta: { title: "My requests" } },
	{
		path: "buying/rfq",
		component: () => import("./RfqList.vue"),
		meta: { title: "Requests for quotation" },
	},
	{
		path: "buying/rfq/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Requests for quotation",
			documentLabel: "Request for quotation",
			doctype: "Request for Quotation",
			listPath: "/app/buying/rfq",
			detailPath: "/app/buying/rfq",
		},
	},
	{
		path: "buying/rfq/new",
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Requests for quotation",
			doctype: "Request for Quotation",
			documentLabel: "Request for quotation",
			detailPath: "/app/buying/rfq",
		},
	},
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
		path: "buying/supplier-quotes",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Supplier quotes",
			documentLabel: "Supplier quote",
			doctype: "Supplier Quotation",
			listPath: "/app/buying/supplier-quotes",
			detailPath: "/app/buying/supplier-quotes",
		},
	},
	{
		path: "buying/supplier-quotes/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Supplier quotation",
			documentLabel: "Supplier quote",
			doctype: "Supplier Quotation",
			listPath: "/app/buying/supplier-quotes",
			detailPath: "/app/buying/supplier-quotes",
		},
	},
	{
		path: "buying/purchase-orders",
		component: () => import("./PurchaseOrders.vue"),
		meta: { title: "Purchase orders" },
	},
	{
		path: "buying/purchase-orders/new",
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Purchase orders",
			doctype: "Purchase Order",
			documentLabel: "Purchase order",
			detailPath: "/app/buying/purchase-orders",
			formSuffix: "/edit",
			sources: { request: "Material Request", quote: "Supplier Quotation" },
			// The API makes an order from a request only with its supplier (as the classic desk asks first).
			needs: { source: "request", key: "supplierId", doctype: "Supplier", label: "Supplier" },
		},
	},
	{
		path: "buying/purchase-orders/:id",
		component: () => import("./PurchaseOrderDetail.vue"),
		meta: { title: "Purchase order" },
	},
	{
		path: "buying/supplier-credits/new",
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Supplier credits",
			doctype: "Purchase Invoice",
			documentLabel: "Debit note",
			detailPath: "/app/finance/supplier-invoices",
			formSuffix: "/edit",
			pickFrom: {
				doctype: "Purchase Invoice",
				label: "Which supplier invoice is it against?",
				query: "invoice",
			},
		},
	},
	{
		path: "buying/suppliers",
		component: () => import("./Suppliers.vue"),
		meta: { title: "Suppliers" },
	},
	{
		path: "buying/suppliers/:id",
		component: () => import("../../pages/masters/MasterForm.vue"),
		meta: { title: "Suppliers", doctype: "Supplier", listPath: "/app/buying/suppliers" },
	},
	// Supplier groups (a tree, as on the classic desk): list, add, and one group by id.
	...["buying/supplier-groups", "buying/supplier-groups/new", "buying/supplier-groups/:id"].map(
		(path, index) => ({
			path,
			component: index
				? () => import("../../pages/masters/MasterForm.vue")
				: () => import("../../pages/masters/MasterList.vue"),
			meta: { title: "Supplier groups", doctype: "Supplier Group", listPath: "/app/buying/supplier-groups" },
		}),
	),
	{
		path: "buying/supplier-onboarding",
		component: () => import("./SupplierOnboarding.vue"),
		meta: { title: "Onboard supplier" },
	},
	{
		path: "buying/goods-received",
		redirect: "/app/stock/goods-received",
	},
];
