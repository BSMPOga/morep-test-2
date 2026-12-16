import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { appRoutes } from "./routes";

const router = createRouter({
	history: createMemoryHistory(),
	routes: [
		{ path: "/desk/:pathMatch(.*)*", component: { render: () => null } },
		{ path: "/app", component: { render: () => null }, children: appRoutes },
	],
});

describe("application record routes", () => {
	it.each([
		["Account", "Cash", "/app/finance/accounts/:id"],
		["Asset", "assets", "/app/assets/:id"],
		["BOM", "bom", "/app/production/boms/:id"],
		["Customer", "customer", "/app/sales/customers/:id"],
		["Item", "item", "/app/stock/items/:id"],
		["Job Card", "job-card", "/app/production/job-card-details/:name"],
		["Journal Entry", "journal", "/app/finance/journals/:name"],
		["Landed Cost Voucher", "landed-cost", "/app/buying/landed-costs/:name"],
		["Location", "location", "/app/assets/locations/:id"],
		["Payment Entry", "payment", "/app/finance/collect/:name"],
		["Payment Terms Template", "Net 30", "/app/finance/payment-terms-templates/:id"],
		["Period Closing Voucher", "ACC-PCV-0001", "/app/finance/period-closing/:name"],
		["Pick List", "pick-list", "/app/stock/pick/:id"],
		["Price List", "price-list", "/app/stock/price-lists/:id"],
		["Pricing Rule", "pricing-rule", "/app/sales/pricing-rules/:id"],
		["Project", "project", "/app/projects/:id"],
		["Purchase Invoice", "purchase-invoice", "/app/finance/supplier-invoices/:id"],
		["Purchase Order", "purchase-order", "/app/buying/purchase-orders/:id"],
		["Purchase Receipt", "purchase-receipt", "/app/stock/goods-received/:id"],
		["Putaway Rule", "putaway-rule", "/app/stock/putaway-rules/:id"],
		["Quotation", "quotation", "/app/sales/quotes/:id"],
		["Request for Quotation", "rfq", "/app/buying/rfq/:id"],
		["Routing", "routing", "/app/production/routings/:id"],
		["Sales Invoice", "sales-invoice", "/app/sales/invoices/new"],
		["Sales Order", "sales-order", "/app/sales/orders/:id"],
		["Shipment", "shipment", "/app/stock/dispatches/:name"],
		["Supplier", "supplier", "/app/buying/suppliers/:id"],
		["Supplier Quotation", "supplier-quotation", "/app/buying/supplier-quotes/:name"],
		["Warehouse", "warehouse", "/app/stock/warehouses/:id"],
		["Work Order", "work-order", "/app/production/work-orders/:name"],
		["Workstation", "workstation", "/app/production/workstations/:id"],
	])("opens %s records in their Morep route", async (doctype, name, routePath) => {
		await router.push(`/app/r/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`);
		expect(router.currentRoute.value.matched.at(-1)?.path).toBe(routePath);
	});

	it("keeps the classic desk fallback for records without a Morep route", async () => {
		await router.push("/app/r/Delivery%20Note/DN-2026-001");
		expect(router.currentRoute.value.fullPath).toBe("/desk/delivery-note/DN-2026-001");
	});
});
