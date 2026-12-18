import type { RouteRecordRaw } from "vue-router";

// The classic Accounts records brought into the app: setup masters (list, new, one row by id), documents (list and
// one by name) and reports. Each uses the same definitions, fields and API as the classic desk.
export const FINANCE_MASTERS = [
	{ path: "finance/accounts", doctype: "Account", title: "Chart of accounts" },
	{ path: "finance/cost-centers", doctype: "Cost Center", title: "Cost centers" },
	{ path: "finance/fiscal-years", doctype: "Fiscal Year", title: "Fiscal years" },
	{ path: "finance/currency-exchange", doctype: "Currency Exchange", title: "Currency exchange" },
	{ path: "finance/banks", doctype: "Bank", title: "Banks" },
	{ path: "finance/bank-accounts", doctype: "Bank Account", title: "Bank accounts" },
	{ path: "finance/payment-terms", doctype: "Payment Term", title: "Payment terms" },
	{
		path: "finance/payment-terms-templates",
		doctype: "Payment Terms Template",
		title: "Payment terms templates",
	},
	{
		path: "finance/sales-tax-templates",
		doctype: "Sales Taxes and Charges Template",
		title: "Sales taxes and charges templates",
	},
	{
		path: "finance/purchase-tax-templates",
		doctype: "Purchase Taxes and Charges Template",
		title: "Purchase taxes and charges templates",
	},
	{ path: "finance/item-tax-templates", doctype: "Item Tax Template", title: "Item tax templates" },
] as const;

export const FINANCE_DOCUMENTS = [
	{
		path: "finance/sales-invoices",
		doctype: "Sales Invoice",
		title: "Sales invoices",
		label: "Sales invoice",
		createPath: "/app/sales/invoices/new",
	},
	{
		path: "finance/payment-reconciliation",
		doctype: "Payment Reconciliation",
		title: "Payment reconciliation",
		label: "Payment reconciliation",
	},
	{
		path: "finance/period-closing",
		doctype: "Period Closing Voucher",
		title: "Period closing vouchers",
		label: "Period closing voucher",
	},
	{
		path: "finance/bank-transactions",
		doctype: "Bank Transaction",
		title: "Bank transactions",
		label: "Bank transaction",
	},
] as const;

export const FINANCE_REPORTS = [
	{ path: "finance/reports/general-ledger", report: "general-ledger", title: "General ledger" },
	{ path: "finance/reports/trial-balance", report: "trial-balance", title: "Trial balance" },
	{
		path: "finance/reports/profit-and-loss",
		report: "profit-and-loss-statement",
		title: "Profit and loss statement",
	},
	{ path: "finance/reports/balance-sheet", report: "balance-sheet", title: "Balance sheet" },
	{ path: "finance/reports/receivable", report: "accounts-receivable", title: "Accounts receivable" },
	{ path: "finance/reports/payable", report: "accounts-payable", title: "Accounts payable" },
	{
		path: "finance/reports/bank-reconciliation",
		report: "bank-reconciliation-statement",
		title: "Bank reconciliation statement",
	},
] as const;

const masterRoutes: RouteRecordRaw[] = FINANCE_MASTERS.flatMap(({ path, doctype, title }) => {
	const meta = { title, doctype, listPath: `/app/${path}` };
	return [
		{ path, component: () => import("../../pages/masters/MasterList.vue"), meta },
		{ path: `${path}/new`, component: () => import("../../pages/masters/MasterForm.vue"), meta },
		{ path: `${path}/:id`, component: () => import("../../pages/masters/MasterForm.vue"), meta },
	];
});
const documentRoutes: RouteRecordRaw[] = FINANCE_DOCUMENTS.flatMap((document) => {
	const { path, doctype, title, label } = document;
	const meta = {
		title,
		documentLabel: label,
		doctype,
		listPath: `/app/${path}`,
		detailPath: `/app/${path}`,
		...("createPath" in document ? { createPath: document.createPath } : {}),
	};
	return [
		{ path, component: () => import("../../pages/documents/AppDocumentList.vue"), meta },
		{ path: `${path}/:name`, component: () => import("../../pages/documents/AppDocumentForm.vue"), meta },
	];
});
const reportRoutes: RouteRecordRaw[] = FINANCE_REPORTS.map(({ path, report, title }) => ({
	path,
	component: () => import("../reports/ReportRun.vue"),
	meta: { title, report, reportTitle: title },
}));

// Accounts package: supplier invoices (P2P.4), collections (O2C.4), bank matching and journals (R2R).
export const routes: RouteRecordRaw[] = [
	{
		path: "finance/bank-clearance",
		component: () => import("./BankClearance.vue"),
		meta: { title: "Bank clearance" },
	},
	...masterRoutes,
	...documentRoutes,
	...reportRoutes,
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
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Journals",
			doctype: "Journal Entry",
			documentLabel: "Journal entry",
			detailPath: "/app/finance/journals",
		},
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
	// Every field of a draft invoice, for one missing its supplier, dates or lines (Match only checks and books).
	{
		path: "finance/supplier-invoices/:name/edit",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Supplier invoices",
			documentLabel: "Supplier invoice",
			doctype: "Purchase Invoice",
			listPath: "/app/finance/supplier-invoices",
			detailPath: "/app/finance/supplier-invoices",
		},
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
