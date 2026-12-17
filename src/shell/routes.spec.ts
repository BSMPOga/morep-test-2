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
	it("shows the stock transfer list and opens the transfer form from its new route", async () => {
		await router.push("/app/stock/move");
		expect(router.currentRoute.value.matched.at(-1)?.path).toBe("/app/stock/move");

		await router.push("/app/stock/move/new");
		expect(router.currentRoute.value.matched.at(-1)?.path).toBe("/app/stock/move/new");
	});

	it.each([
		["Account", "Cash", "/app/finance/accounts/:id"],
		["Asset", "assets", "/app/assets/:name"],
		["Asset Movement", "ACC-ASM-0001", "/app/assets/move/:name"],
		["Asset Repair", "ACC-ASR-0001", "/app/assets/repairs/:name"],
		["Blanket Order", "MFG-BLR-0001", "/app/production/blanket-orders/:name"],
		["Batch", "BATCH-0001", "/app/stock/batches/:id"],
		["BOM", "bom", "/app/production/boms/:id"],
		["Customer", "customer", "/app/sales/customers/:id"],
		["Customer Group", "Commercial", "/app/sales/customer-groups/:id"],
		["Delivery Note", "DN-2026-001", "/app/stock/note/:name"],
		["Item", "item", "/app/stock/items/:id"],
		["Job Card", "job-card", "/app/production/job-card-details/:name"],
		["Journal Entry", "journal", "/app/finance/journals/:name"],
		["Landed Cost Voucher", "landed-cost", "/app/buying/landed-costs/:name"],
		["Location", "location", "/app/assets/locations/:id"],
		["Material Request", "MAT-MR-0001", "/app/buying/request-details/:name"],
		["Packing Slip", "MAT-PAC-0001", "/app/stock/slips/:name"],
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
		["Quality Inspection", "MAT-QA-0001", "/app/stock/inspections/:name"],
		["Quality Inspection Parameter", "Moisture", "/app/stock/inspections/criteria/:id"],
		["Quality Inspection Template", "Incoming", "/app/stock/inspections/template/:id"],
		["Quotation", "quotation", "/app/sales/quotes/:id"],
		["Request for Quotation", "rfq", "/app/buying/rfq/:name"],
		["Routing", "routing", "/app/production/routings/:id"],
		["Sales Invoice", "sales-invoice", "/app/sales/invoices/new"],
		["Sales Order", "sales-order", "/app/sales/orders/:id"],
		["Serial No", "SN-0001", "/app/stock/serial/:id"],
		["Shipment", "shipment", "/app/stock/dispatches/:name"],
		["Stock Entry", "MAT-STE-0001", "/app/stock/entries/:name"],
		["Stock Reconciliation", "MAT-RECO-0001", "/app/stock/count/:name"],
		["Subcontracting Order", "SC-ORD-0001", "/app/production/subcontracting-orders/:name"],
		["Supplier", "supplier", "/app/buying/suppliers/:id"],
		["Supplier Group", "Raw Material", "/app/buying/supplier-groups/:id"],
		["Supplier Quotation", "supplier-quotation", "/app/buying/supplier-quotes/:name"],
		["Task", "TASK-0001", "/app/projects/task-list/:id"],
		["Timesheet", "TS-0001", "/app/projects/time/:name"],
		["Warehouse", "warehouse", "/app/stock/warehouses/:id"],
		["Work Order", "work-order", "/app/production/work-orders/:name"],
		["Workstation", "workstation", "/app/production/workstations/:id"],
		["Workstation Type", "Assembly", "/app/production/workstation-types/:id"],
	])("opens %s records in their Morep route", async (doctype, name, routePath) => {
		await router.push(`/app/r/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`);
		expect(router.currentRoute.value.matched.at(-1)?.path).toBe(routePath);
	});

	it("keeps the classic desk fallback for records without a Morep route", async () => {
		await router.push("/app/r/Expense%20Claim/HR-EXP-0001");
		expect(router.currentRoute.value.fullPath).toBe("/desk/expense-claim/HR-EXP-0001");
	});
});
