import type { RouteRecordRaw } from "vue-router";

// Stock operations: pick an order (O2C.2.1, PHONE.8.1), dispatch to the customer (O2C.2.2), inspect incoming goods
// (QA.1.1). QA.1.2 (raise a non-conformance) stays the "Not available yet" placeholder.
const packingSlips = {
	title: "Packing slips",
	documentLabel: "Packing slip",
	doctype: "Packing Slip",
	listPath: "/app/stock/slips",
	detailPath: "/app/stock/slips",
};
const deliveryNotes = {
	title: "Delivery notes",
	documentLabel: "Delivery note",
	doctype: "Delivery Note",
	listPath: "/app/stock/note",
	detailPath: "/app/stock/note",
};
const inspections = {
	title: "Quality inspections",
	documentLabel: "Quality inspection",
	doctype: "Quality Inspection",
	listPath: "/app/stock/inspections",
	detailPath: "/app/stock/inspections",
};

export const routes: RouteRecordRaw[] = [
	{
		path: "stock/pick",
		component: () => import("./PickAndPack.vue"),
		meta: { title: "Pick and pack" },
	},
	{
		path: "stock/dispatch",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: {
			title: "Dispatch",
			documentLabel: "Dispatch",
			doctype: "Shipment",
			listPath: "/app/stock/dispatch",
			detailPath: "/app/stock/dispatches",
		},
	},
	{
		path: "stock/dispatches/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: {
			title: "Dispatch",
			documentLabel: "Dispatch",
			doctype: "Shipment",
			listPath: "/app/stock/dispatch",
			detailPath: "/app/stock/dispatches",
		},
	},
	{
		path: "stock/slips",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: packingSlips,
	},
	{
		path: "stock/slips/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: packingSlips,
	},
	{
		path: "stock/note",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: deliveryNotes,
	},
	{
		path: "stock/note/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: deliveryNotes,
	},
	{
		path: "stock/inspections",
		component: () => import("../../pages/documents/AppDocumentList.vue"),
		meta: inspections,
	},
	{
		path: "stock/inspections/:name",
		component: () => import("../../pages/documents/AppDocumentForm.vue"),
		meta: inspections,
	},
	{
		path: "stock/pick/:id/setup",
		component: () => import("./PickListSetup.vue"),
		meta: { title: "Add pick and pack" },
	},
	{
		path: "stock/pick/:id",
		component: () => import("./PickPage.vue"),
		meta: { title: "Pick an order" },
	},
	{
		path: "stock/dispatch/:id",
		component: () => import("./DispatchPage.vue"),
		meta: { title: "Dispatch to the customer" },
	},
	{
		path: "stock/quality/inspect",
		component: () => import("./InspectPage.vue"),
		meta: { title: "Inspect incoming goods" },
	},
];
