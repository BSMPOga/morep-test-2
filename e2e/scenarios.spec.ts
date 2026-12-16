import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { newAdmin } from "./support/ui";

// Figma page 20 (docs/frontend/SCENARIOS.md): one test per scenario whose frames are built, on the real API through
// the Morep screens. Scenarios whose frames are shells, or that need something the API lacks, are listed as skipped.
const API = `http://localhost:${process.env.E2E_API_PORT ?? "3000"}`;
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };

type Row = Record<string, unknown> & { id: string; name: string; isGroup?: boolean };

// Setup records are made through the API with the admin's session; each test builds what it needs.
async function api(page: Page, request: APIRequestContext) {
	const session = await page.evaluate(() => JSON.parse(localStorage.getItem("morep.session") ?? "{}"));
	const headers = { Authorization: `Bearer ${session.accessToken}` };
	const get = async (path: string) => (await request.get(`${API}${path}`, { headers })).json();
	const send = async (method: "post" | "put", path: string, data: unknown = {}) => {
		const response = await request[method](`${API}${path}`, { headers, data });
		expect(response.ok(), `${path}: ${await response.text()}`).toBeTruthy();
		return response.json();
	};
	const post = (path: string, data?: unknown) => send("post", path, data);
	const put = (path: string, data: unknown) => send("put", path, data);
	const find = async (doctype: string, test: (row: Row) => boolean) =>
		(await get(`/masters/${encodeURIComponent(doctype)}/page?limit=300`)).rows.find(test) as Row;
	const today = new Date().toISOString().slice(0, 10);

	async function basics() {
		const group = await find("Item Group", (row) => !row.isGroup);
		const uom = await find("UOM", (row) => row.name === "Nos");
		const stores = await find("Warehouse", (row) => row.name === "Stores");
		return { group, uom, stores };
	}
	async function item(code: string) {
		const { group, uom } = await basics();
		return post("/masters/Item", {
			itemCode: code,
			itemGroupId: group.id,
			stockUomId: uom.id,
		}) as Promise<Row>;
	}
	// A purchase order for 10 units at `rate`; left as a draft, or taken to approved.
	async function purchaseOrder(supplierName: string, code: string, rate: string, approved: boolean) {
		const { uom, stores } = await basics();
		const supplier = await post("/masters/Supplier", { supplierName });
		const stock = await item(code);
		const order = await post("/documents/Purchase%20Order");
		await put(`/documents/Purchase%20Order/${order.name}`, {
			supplierId: supplier.id,
			transactionDate: today,
			scheduleDate: today,
			currency: "CAD",
			conversionRate: "1",
			items: [
				{ itemId: stock.id, qty: "10", uomId: uom.id, conversionFactor: "1", rate, warehouseId: stores.id },
			],
		});
		if (approved) {
			await post(`/documents/Purchase%20Order/${order.name}/request-approval`);
			await post(`/documents/Purchase%20Order/${order.name}/approve`);
		}
		return order.name as string;
	}
	// A draft sales order for 10 units at `rate`, waiting in the inbox to be submitted.
	async function draftSalesOrder(customerName: string, code: string, rate: string) {
		const { uom, stores } = await basics();
		const customer = await post("/masters/Customer", { customerName });
		const stock = await item(code);
		const order = await post("/documents/Sales%20Order");
		await put(`/documents/Sales%20Order/${order.name}`, {
			customerId: customer.id,
			transactionDate: today,
			deliveryDate: today,
			currency: "CAD",
			conversionRate: "1",
			items: [
				{ itemId: stock.id, qty: "10", uomId: uom.id, conversionFactor: "1", rate, warehouseId: stores.id },
			],
		});
		return order.name as string;
	}
	return { get, post, put, find, basics, item, purchaseOrder, draftSalesOrder, today };
}

async function pick(page: Page, label: string, option: string) {
	const box = page.getByRole("combobox", { name: label, exact: true }).first();
	await box.click();
	await box.fill(option);
	await page.getByRole("option", { name: option }).first().click();
}

test("TS-01 approve a purchase request with context", async ({ page, request }) => {
	// The backend has no approvals API, so the inbox lists drafts: the amount sits on the card and Submit is the
	// approval. A draft purchase order cannot be submitted without the order approval step, so a sales order is used.
	await page.setViewportSize(DESKTOP);
	await newAdmin(page, request);
	const seed = await api(page, request);
	const order = await seed.draftSalesOrder("Maple Ridge", "CEM-01", "565");
	await page.goto("/app/home/approvals");
	const card = page.locator("article", { hasText: order });
	await expect(card).toContainText("CA$5,650.00");
	const started = Date.now();
	await card.getByRole("button", { name: "Submit" }).click();
	await expect(card).toBeHidden();
	expect(Date.now() - started).toBeLessThan(30_000);
});

test("TS-02 raise a request from site", async ({ page, request }) => {
	await page.setViewportSize(PHONE);
	await newAdmin(page, request);
	const seed = await api(page, request);
	// The request screen has no warehouse, and the API wants one for a stock item, so the item is a service item.
	const { group, uom } = await seed.basics();
	await seed.post("/masters/Item", {
		itemCode: "CEMENT-BAG",
		itemGroupId: group.id,
		stockUomId: uom.id,
		isStockItem: false,
	});
	await page.goto("/app/buying/requests/new");
	await pick(page, "Item", "CEMENT-BAG");
	await page.getByRole("textbox", { name: "Quantity" }).fill("120");
	await page.getByRole("button", { name: "Send request" }).click();
	const sentLine = page.getByText(/Request .+ sent to purchasing\./);
	await expect(sentLine).toBeVisible();
	const sent = (await sentLine.innerText()).split(" ")[1];
	await page.getByRole("link", { name: "My requests" }).click();
	await expect(page).toHaveURL(/\/app\/home\/my-requests$/);
	await expect(page.getByText(sent).first()).toBeVisible();
});

test("TS-03 receive goods at the dock", async ({ page, request }) => {
	await page.setViewportSize(PHONE);
	await newAdmin(page, request);
	const seed = await api(page, request);
	const order = await seed.purchaseOrder("Lakeshore Supply", "REBAR-12", "5", true);
	await page.goto("/app/stock/receive");
	await page.getByRole("button", { name: "Type the PO number" }).click();
	await page.getByLabel("PO number").fill(order);
	await page.getByRole("button", { name: "Open order" }).click();
	await expect(page).toHaveURL(new RegExp(`/app/stock/receive/${order}$`));
	await page.getByRole("textbox", { name: /Received REBAR-12/ }).fill("10");
	await page.getByRole("button", { name: "Confirm receipt" }).click();
	await expect(page).toHaveURL(/\/app\/stock\/goods-received\/MAT-PRE-\d{4}-\d+$/);
	await expect(page.getByText("Received and put away")).toBeVisible();
});

test("TS-04 match a supplier invoice", async ({ page, request }) => {
	// The three-way match, the +CA$45.60 difference and routing to Claire are held back; this checks the built path.
	await page.setViewportSize(DESKTOP);
	await newAdmin(page, request);
	const seed = await api(page, request);
	const order = await seed.purchaseOrder("Great Lakes Steel", "STEEL-01", "5", true);
	const invoice = await seed.post(
		`/documents/Purchase%20Invoice/from/Purchase%20Order/${encodeURIComponent(order)}`,
	);
	await page.goto("/app/finance/supplier-invoices");
	await expect(page.getByRole("link", { name: invoice.name })).toBeVisible();
	await page.getByRole("link", { name: invoice.name }).click();
	await expect(page).toHaveURL(/\/match$/);
	await page.getByLabel("Supplier invoice no.").fill("INV-88214");
	const month = new Date().toLocaleString("en", { month: "short" });
	await page.getByLabel("Invoice date").fill(`${seed.today.slice(8)} ${month} ${seed.today.slice(0, 4)}`);
	await page.getByLabel("Invoice date").blur();
	await page.getByRole("button", { name: "Book invoice" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toContainText(`${invoice.name} booked`);
});

test.skip("TS-05 pay suppliers safely: payment run approval and the bank-detail hold (P2P.5, P2P.6) are shells, with no payment-run or bank-change API", () => {});

test.skip("TS-06 match the bank: a suggested match needs a bank account, a statement line and a submitted payment entry of the same amount, which the API alone cannot set up here", () => {});

test.skip("TS-07 close the month: the close checklist (R2R.3.1) and the closed-period journal block (R2R.2.1) are shells", () => {});

test.skip("TS-08 explain a variance: Trace a variance (R2R.4.1) is a shell", () => {});

test("TS-09 take an order with a credit check", async ({ page, request }) => {
	await page.setViewportSize(DESKTOP);
	await newAdmin(page, request);
	const seed = await api(page, request);
	await seed.post("/masters/Customer", { customerName: "Maple Ridge", creditLimit: "100" });
	await seed.item("KIT-9");
	await page.goto("/app/sales/orders/new");
	await pick(page, "Customer", "Maple Ridge");
	await pick(page, "Item 1", "KIT-9");
	await page.getByLabel("Qty 1").fill("10");
	await page.getByLabel("Rate 1").fill("25");
	await page.getByRole("button", { name: "More details" }).click();
	await pick(page, "Ship from warehouse", "Stores");
	await page.getByRole("button", { name: "Confirm order" }).click();
	const banner = page.getByRole("alert").filter({ hasText: "Credit limit crossed for customer Maple Ridge" });
	await expect(banner).toBeVisible();
	await expect(page).toHaveURL(/\/app\/sales\/orders\/new/);
});

test("TS-10 find a report", async ({ page, request }) => {
	// "Ask a question" is held back; the catalogue search stands in for it.
	await page.setViewportSize(DESKTOP);
	await newAdmin(page, request);
	await page.goto("/app/reports");
	await page.getByRole("searchbox", { name: "What do you want to know?" }).fill("owes");
	await page.getByRole("link", { name: "Accounts Receivable", exact: true }).click();
	await expect(page).toHaveURL(/\/app\/reports\/accounts-receivable$/);
	await page.getByRole("button", { name: "Run report" }).click();
	await expect(page.getByText("Rows shown")).toBeVisible();
});

test.skip("AT-01 self-approval: approval routing and the hidden Approve (PT-13) are not built, and the API has no approvals", () => {});
test.skip("AT-02 over limit: approval limits exist only as sample data, the API has none", () => {});
test.skip("AT-03 delegation abuse: delegation (INBOX.2.1) is a shell", () => {});
test.skip("AT-04 closed period: the frames (INV.2.1, R2R.2.1) are shells", () => {});

test("AT-05 negative stock", async ({ page, request }) => {
	await page.setViewportSize(DESKTOP);
	await newAdmin(page, request);
	const seed = await api(page, request);
	const { uom, stores } = await seed.basics();
	const rebar = await seed.item("REBAR-16");
	const parent = await seed.find("Warehouse", (row) => row.isGroup);
	await seed.post("/masters/Warehouse", { warehouseName: "Vaughan site", parentWarehouseId: parent.id });
	const receipt = await seed.post("/documents/Stock%20Entry");
	await seed.put(`/documents/Stock%20Entry/${receipt.name}`, {
		purpose: "Material Receipt",
		postingDate: seed.today,
		toWarehouseId: stores.id,
		items: [{ itemId: rebar.id, tWarehouseId: stores.id, qty: "12", uomId: uom.id, basicRate: "10" }],
	});
	await seed.post(`/documents/Stock%20Entry/${receipt.name}/submit`);

	await page.goto("/app/stock/move/new");
	await pick(page, "From", "Stores");
	await pick(page, "To", "Vaughan site");
	await pick(page, "Item", "REBAR-16");
	await page.getByRole("textbox", { name: "Qty" }).first().fill("60");
	await page.getByRole("button", { name: "Move", exact: true }).click();
	await expect(page.getByRole("alert").first()).toBeVisible();
	await expect(page.getByRole("alert").first()).toContainText(/REBAR-16|stock|negative/i);
	await expect(page.getByText(/MAT-STE-\d{4}-\d+ moved the stock/)).toHaveCount(0);
});

test.skip("AT-06 duplicate supplier invoice: the duplicate-bill error state (P2P.4.2) is not built", () => {});
test.skip("AT-07 offline replay: the offline queue frame (PHONE.1.2) is a shell", () => {});
test.skip("AT-08 AI low confidence: AI invoice reading is held back (CAP-21)", () => {});
test.skip("AT-09 money hidden: needs a second user with a Stock User role; no frames to drive", () => {});
test.skip("AT-10 bank change fraud: the bank-change hold (P2P.6.1) is a shell", () => {});
test.skip("AT-11 concurrent edit: the stale-edit message (P2P.2.3) is not built", () => {});
test.skip("AT-12 reverse with dependants: Reverse (P2P.4.3) has no screen action yet", () => {});
test.skip("AT-13 SoD role conflict: the separation-of-duties check (SET.2.1) is not built", () => {});

test("AT-14 keyboard only", async ({ page, request }) => {
	await page.setViewportSize(DESKTOP);
	await newAdmin(page, request);
	const seed = await api(page, request);
	const order = await seed.draftSalesOrder("Maple Ridge", "CEM-14", "10");
	await page.goto("/app/home");
	await expect(page.getByRole("navigation", { name: "Modules" })).toBeVisible();
	await page.keyboard.press("Control+k");
	await expect(page.getByRole("dialog")).toBeVisible();
	await page.keyboard.type("approvals");
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/\/app\/home\/approvals$/);
	const card = page.locator("article", { hasText: order });
	await expect(card).toBeVisible();
	// Focus moves to the content area when Go to closes; it never falls back to the page body.
	await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("main");

	// Tab reaches Submit (the real inbox's Approve) from the content area and focus is visible on every stop.
	let reached = false;
	for (let i = 0; i < 30 && !reached; i++) {
		await page.keyboard.press("Tab");
		const focused = page.locator(":focus-visible");
		await expect(focused).toHaveCount(1);
		reached = await focused.evaluate(
			(el, ref) => el.textContent?.trim() === "Submit" && !!el.closest("article")?.textContent?.includes(ref),
			order,
		);
	}
	expect(reached).toBe(true);
	await page.keyboard.press("Enter");
	await expect(card).toBeHidden();
});

test("AT-15 a blocked banner is announced", async ({ page, request }) => {
	await page.setViewportSize(DESKTOP);
	await newAdmin(page, request);
	const seed = await api(page, request);
	// A sales order for a customer over its limit is refused by the API; the banner is an alert with its message.
	await seed.post("/masters/Customer", { customerName: "Over Limit Co", creditLimit: "10" });
	await seed.item("KIT-15");
	await page.goto("/app/sales/orders/new");
	await pick(page, "Customer", "Over Limit Co");
	await pick(page, "Item 1", "KIT-15");
	await page.getByLabel("Qty 1").fill("10");
	await page.getByLabel("Rate 1").fill("25");
	await page.getByRole("button", { name: "More details" }).click();
	await pick(page, "Ship from warehouse", "Stores");
	await page.getByRole("button", { name: "Confirm order" }).click();
	const banner = page.getByRole("alert").filter({ hasText: "Credit limit crossed" });
	await expect(banner).toBeVisible();
	await expect(banner).toHaveAttribute("role", "alert");
});

test.skip("AT-16 company leak: no company switcher or second company's records are built (HOME.3 blocked, O2C.6.1)", () => {});
