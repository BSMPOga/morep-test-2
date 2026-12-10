import type { RouteRecordRaw } from "vue-router";

// Accounts package: supplier invoices (P2P.4), collections (O2C.4), bank matching and journals (R2R).
export const routes: RouteRecordRaw[] = [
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
		path: "finance/bank-matching",
		component: () => import("./BankMatching.vue"),
		meta: { title: "Bank matching" },
	},
	{
		path: "finance/journals/new",
		component: () => import("./JournalNew.vue"),
		meta: { title: "Post a journal" },
	},
];
