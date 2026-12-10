import type { RouteRecordRaw } from "vue-router";

// Stock package: receiving, returns, moving and counting stock, tracing a batch.
export const routes: RouteRecordRaw[] = [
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
