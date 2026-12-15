import type { RouteRecordRaw } from "vue-router";

const setupMasters = [
	{ path: "stock/warehouses", doctype: "Warehouse", title: "Warehouses", listView: true },
	{ path: "stock/items", doctype: "Item", title: "Items" },
	{ path: "stock/price-lists", doctype: "Price List", title: "Price lists" },
	{ path: "stock/putaway-rules", doctype: "Putaway Rule", title: "Putaway rules" },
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

// Stock package: receiving, returns, moving and counting stock, tracing a batch.
export const routes: RouteRecordRaw[] = [
	{
		path: "stock/overview",
		component: () => import("./StockOverview.vue"),
		meta: { title: "Stock overview" },
	},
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
	{
		path: "stock/goods-received/:id",
		component: () => import("./GoodsReceived.vue"),
		meta: { title: "Goods received" },
	},
	{
		path: "stock/returns/new",
		component: () => import("./ReturnGoods.vue"),
		meta: { title: "Return goods" },
	},
	{
		path: "stock/move",
		component: () => import("./MoveStock.vue"),
		meta: { title: "Move stock" },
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
		component: () => import("./CountStock.vue"),
		meta: { title: "Count stock" },
	},
];
