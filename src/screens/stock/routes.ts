import type { RouteRecordRaw } from "vue-router";

const setupMasters = [
	{ path: "stock/warehouses", doctype: "Warehouse", title: "Warehouses", listView: true },
	{ path: "stock/items", doctype: "Item", title: "Items" },
	{ path: "stock/price-lists", doctype: "Price List", title: "Price lists" },
	{ path: "stock/putaway-rules", doctype: "Putaway Rule", title: "Putaway rules" },
	{ path: "stock/serial", doctype: "Serial No", title: "Serial" },
	{ path: "stock/batches", doctype: "Batch", title: "Batch" },
	{ path: "stock/item-groups", doctype: "Item Group", title: "Item groups", listView: true },
	{ path: "stock/uoms", doctype: "UOM", title: "Units of measure" },
	{ path: "stock/item-prices", doctype: "Item Price", title: "Item prices" },
	{
		path: "stock/inspections/template",
		doctype: "Quality Inspection Template",
		title: "Quality inspection templates",
	},
	{
		path: "stock/inspections/criteria",
		doctype: "Quality Inspection Parameter",
		title: "Quality inspection criteria",
	},
] as const;

const setupMasterRoutes: RouteRecordRaw[] = setupMasters.flatMap((master) => {
	const { path, doctype, title } = master;
	const meta = {
		title,
		doctype,
		listPath: `/app/${path}`,
		...("listView" in master && master.listView ? { listView: true } : {}),
	};
	return [
		{ path, component: () => import("../../pages/masters/MasterList.vue"), meta },
		{ path: `${path}/new`, component: () => import("../../pages/masters/MasterForm.vue"), meta },
		{ path: `${path}/:id`, component: () => import("../../pages/masters/MasterForm.vue"), meta },
	];
});

// The stock reports, each at its own Stock route; the report screen runs them (as at /app/reports/:slug).
const stockReports: RouteRecordRaw[] = [
	{ path: "stock/overview", report: "stock-balance", title: "Stock overview" },
	{ path: "stock/ledger", report: "stock-ledger", title: "Stock ledger" },
	{ path: "stock/ageing", report: "stock-ageing", title: "Stock ageing" },
	{ path: "stock/projected", report: "stock-projected-qty", title: "Projected stock" },
].map(({ path, report, title }) => ({
	path,
	component: () => import("../reports/ReportRun.vue"),
	meta: { title, report, reportTitle: title },
}));

// Stock counts: posted reconciliations in a list; its create button opens the count screen.
const count = {
	title: "Stock count",
	documentLabel: "Stock count",
	doctype: "Stock Reconciliation",
	listPath: "/app/stock/count",
	detailPath: "/app/stock/count",
	createPath: "/app/stock/count/new",
};

// Stock package: receiving, returns, moving and counting stock, tracing a batch.
export const routes: RouteRecordRaw[] = [
	{
		path: "stock/stock-entries/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Stock entries",
			documentLabel: "Stock entry",
			doctype: "Stock Entry",
			listPath: "/app/stock/move",
			detailPath: "/app/stock/stock-entries",
		},
	},
	{
		path: "stock/reconciliations/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Stock counts",
			documentLabel: "Stock count",
			doctype: "Stock Reconciliation",
			listPath: "/app/stock/count",
			detailPath: "/app/stock/reconciliations",
		},
	},
	{
		path: "stock/receipts/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Goods received",
			documentLabel: "Purchase receipt",
			doctype: "Purchase Receipt",
			listPath: "/app/stock/goods-received",
			detailPath: "/app/stock/receipts",
		},
	},
	...stockReports,
	// Every stock entry (receipts, issues, transfers, manufacture) on the classic fields; Move stock is the
	// transfer job.
	...["stock/entries", "stock/entries/:name"].map((path, index) => ({
		path,
		component: index
			? () => import("../../pages/documents/AppDocumentForm.vue")
			: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Stock entries",
			documentLabel: "Stock entry",
			doctype: "Stock Entry",
			listPath: "/app/stock/entries",
			detailPath: "/app/stock/entries",
		},
	})),
	...setupMasterRoutes,
	{
		path: "stock/arriving",
		component: () => import("./ArrivingToday.vue"),
		meta: { title: "Arriving today" },
	},
	{
		path: "stock/receive/:orderId",
		component: () => import("./ReceiveGoods.vue"),
		meta: { title: "Receive goods" },
	},
	// Received goods: every purchase receipt; one opens on the receipt screen, and create starts a receipt.
	{
		path: "stock/goods-received",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Goods received",
			documentLabel: "Purchase receipt",
			doctype: "Purchase Receipt",
			listPath: "/app/stock/goods-received",
			detailPath: "/app/stock/goods-received",
			createPath: "/app/stock/arriving",
		},
	},
	{
		path: "stock/goods-received/:id",
		component: () => import("./GoodsReceived.vue"),
		meta: { title: "Goods received" },
	},
	{
		path: "stock/returns/new",
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Returns",
			doctype: "Purchase Receipt",
			documentLabel: "Return",
			detailPath: "/app/stock/receipts",
			pickFrom: {
				doctype: "Purchase Receipt",
				label: "Which goods received are being returned?",
				query: "receipt",
			},
		},
	},
	{
		path: "stock/move",
		component: () => import("./MoveStockList.vue"),
		meta: { title: "Stock transfers" },
	},
	{
		path: "stock/move/new",
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Move stock",
			doctype: "Stock Entry",
			documentLabel: "Stock entry",
			detailPath: "/app/stock/stock-entries",
		},
	},
	{
		path: "stock/trace",
		component: () => import("./TraceBatch.vue"),
		meta: { title: "Trace a batch" },
	},
	{
		path: "stock/receive",
		component: () => import("./ScanToReceive.vue"),
		meta: { title: "Receive" },
	},
	{
		path: "stock/count",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: count,
	},
	{
		path: "stock/count/new",
		component: () => import("../../pages/documents/NewDocument.vue"),
		meta: {
			title: "Count stock",
			doctype: "Stock Reconciliation",
			documentLabel: "Stock count",
			detailPath: "/app/stock/reconciliations",
		},
	},
	{
		path: "stock/count/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: count,
	},
	{
		path: "stock/landed-costs",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Landed costs",
			documentLabel: "Landed cost voucher",
			doctype: "Landed Cost Voucher",
			listPath: "/app/stock/landed-costs",
			detailPath: "/app/stock/landed-costs",
		},
	},
	{
		path: "stock/landed-costs/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Landed cost voucher",
			documentLabel: "Landed cost voucher",
			doctype: "Landed Cost Voucher",
			listPath: "/app/stock/landed-costs",
			detailPath: "/app/stock/landed-costs",
		},
	},
];
