import type { RouteRecordRaw } from "vue-router";

// Accounts package: supplier invoices (P2P.4), collections (O2C.4), bank matching and journals (R2R).
export const routes: RouteRecordRaw[] = [
	{
		path: "finance/journals",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Journals",
			documentLabel: "Journal Entry",
			doctype: "Journal Entry",
			listPath: "/app/finance/journals",
			detailPath: "/app/finance/journals",
			createPath: "/app/finance/journals/new",
		},
	},
	{
		path: "finance/journals/new",
		component: () => import("./JournalNew.vue"),
		meta: { title: "Post a journal" },
	},
	{
		path: "finance/journals/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Journals",
			documentLabel: "Journal Entry",
			doctype: "Journal Entry",
			listPath: "/app/finance/journals",
			detailPath: "/app/finance/journals",
		},
	},
	{
		path: "finance/statements",
		component: () => import("./FinancialStatements.vue"),
		meta: { title: "Financial statements" },
	},
	{
		path: "finance/supplier-invoices",
		component: () => import("./SupplierInvoices.vue"),
		meta: { title: "Supplier invoices" },
	},
	{
		path: "finance/supplier-invoices/:id/match",
		component: () => import("./MatchInvoice.vue"),
		meta: { title: "Match a supplier invoice" },
	},
	{
		path: "finance/supplier-invoices/:id",
		component: () => import("./InvoiceBooked.vue"),
		meta: { title: "Supplier invoice" },
	},
	{
		path: "finance/collect",
		component: () => import("./Collections.vue"),
		meta: { title: "Collections" },
	},
	{
		path: "finance/collect/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Collections",
			documentLabel: "Payment entry",
			doctype: "Payment Entry",
			listPath: "/app/finance/collect",
			detailPath: "/app/finance/collect",
		},
	},
	{
		path: "finance/bank-matching",
		component: () => import("./BankMatching.vue"),
		meta: { title: "Bank matching" },
	},
];
