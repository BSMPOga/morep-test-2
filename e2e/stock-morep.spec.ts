import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { newAdmin } from "./support/ui";

// The Morep stock screens (Figma pages 08, 10, 18) on the real API: arriving today → receive against an order →
// goods received → move → count → return. Setup records and the approved purchase order are made through the API.
const API = `http://localhost:${process.env.E2E_API_PORT ?? "3000"}`;

async function seed(page: Page, request: APIRequestContext) {
	const session = await page.evaluate(() => JSON.parse(localStorage.getItem("morep.session") ?? "{}"));
	const headers = { Authorization: `Bearer ${session.accessToken}` };
	const get = async (path: string) => (await request.get(`${API}${path}`, { headers })).json();
	const post = async (path: string, data: unknown = {}) => {
		const response = await request.post(`${API}${path}`, { headers, data });
		expect(response.ok(), `${path}: ${await response.text()}`).toBeTruthy();
		return response.json();
	};
	const put = async (path: string, data: unknown) => {
		const response = await request.put(`${API}${path}`, { headers, data });
		expect(response.ok(), `${path}: ${await response.text()}`).toBeTruthy();
		return response.json();
	};
	const group = (await get("/masters/Item%20Group/page?limit=50")).rows.find(
		(row: { isGroup: boolean }) => !row.isGroup,
	);
	const uom = (await get("/masters/UOM/page?limit=300")).rows.find(
		(row: { name: string }) => row.name === "Nos",
	);
	const stores = (await get("/masters/Warehouse/page?limit=50")).rows.find(
		(row: { name: string }) => row.name === "Stores",
	);
	const parent = (await get("/masters/Warehouse/page?limit=50")).rows.find(
		(row: { isGroup: boolean }) => row.isGroup,
	);
	await post("/masters/Warehouse", { warehouseName: "Dock", parentWarehouseId: parent.id });
	const supplier = await post("/masters/Supplier", { supplierName: "Lakeshore Supply" });
	const item = await post("/masters/Item", {
		itemCode: "CEMENT-40",
		itemGroupId: group.id,
		stockUomId: uom.id,
	});
	const order = await post("/documents/Purchase%20Order");
	const today = new Date().toISOString().slice(0, 10);
	await put(`/documents/Purchase%20Order/${order.name}`, {
		supplierId: supplier.id,
		transactionDate: today,
		scheduleDate: today,
		currency: "CAD",
		conversionRate: "1",
		items: [
			{ itemId: item.id, qty: "10", uomId: uom.id, conversionFactor: "1", rate: "5", warehouseId: stores.id },
		],
	});
	await post(`/documents/Purchase%20Order/${order.name}/request-approval`);
	await post(`/documents/Purchase%20Order/${order.name}/approve`);
	return order.name as string;
}

async function pick(page: Page, label: string, option: string) {
	const box = page.getByRole("combobox", { name: label, exact: true }).first();
	await box.click();
	await box.fill(option);
	await page.getByRole("option", { name: option }).first().click();
}

test("arriving today → receive → move → count → return, on the real API", async ({ page, request }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await newAdmin(page, request);
	const order = await seed(page, request);

	// P2P.3.1: the order is expected; the primary action receives it.
	await page.goto("/app/stock/arriving");
	await expect(page.getByRole("heading", { level: 1 })).toContainText("Arriving today");
	await expect(page.getByRole("link", { name: order, exact: true })).toBeVisible();
	await page.getByRole("link", { name: `Receive ${order}` }).click();

	// P2P.3.2: count 8 of the 10 ordered and confirm.
	await expect(page).toHaveURL(new RegExp(`/app/stock/receive/${order}$`));
	await expect(page.getByRole("heading", { level: 1 })).toContainText("Receive from Lakeshore Supply");
	await page.getByRole("textbox", { name: /Received CEMENT-40/ }).fill("8");
	await expect(page.getByText("1 line differs from the order")).toBeVisible();
	await page.getByRole("button", { name: "Confirm receipt" }).click();

	// P2P.3.3: goods received.
	await expect(page).toHaveURL(/\/app\/stock\/goods-received\/MAT-PRE-\d{4}-\d+$/);
	const receipt = page.url().split("/").pop()!;
	await expect(page.getByRole("heading", { level: 1 })).toContainText(`${receipt} received`);
	await expect(page.getByText("Received and put away")).toBeVisible();

	// INV.1.1: move 3 from Stores to Dock.
	await page.goto("/app/stock/move");
	await page.getByRole("link", { name: "Move stock" }).click();
	await expect(page).toHaveURL("/app/stock/move/new");
	await pick(page, "From", "Stores");
	await pick(page, "To", "Dock");
	await pick(page, "Item", "CEMENT-40");
	await expect(page.getByRole("cell", { name: "8", exact: true })).toBeVisible();
	await page.getByRole("textbox", { name: "Qty" }).first().fill("3");
	await page.getByRole("button", { name: "Move", exact: true }).click();
	await expect(page.getByText(/MAT-STE-\d{4}-\d+ moved the stock/)).toBeVisible();
	await page.getByRole("link", { name: "Back to transfers" }).click();
	await expect(page.getByRole("cell", { name: /MAT-STE-\d{4}-\d+/ })).toHaveCount(2);

	// INV.2.1: count Stores and find 4 on the shelf.
	await page.goto("/app/stock/count/new");
	await pick(page, "Warehouse", "Stores");
	await page.getByRole("textbox", { name: /Counted CEMENT-40/ }).fill("4");
	await expect(page.getByText(/Net difference/)).toBeVisible();
	await page.getByRole("button", { name: "Post count" }).click();
	await expect(page.getByText(/MAT-RECO-\d{4}-\d+ posted/)).toBeVisible();

	// P2P.7.1: send one back to the supplier.
	await page.goto(`/app/stock/returns/new?receipt=${receipt}`);
	await page.getByRole("textbox", { name: /Returning CEMENT-40/ }).fill("1");
	await page.getByRole("button", { name: "Return goods" }).click();
	// P2P.7.1 → P2P.7.2: the next step is booking the supplier credit; the return itself stays one click away.
	await expect(page.getByRole("link", { name: "Book the supplier credit" })).toHaveAttribute(
		"href",
		"/app/buying/supplier-credits/new",
	);
	await page.getByRole("link", { name: /See return MAT-PR-RET-/ }).click();
	await expect(page).toHaveURL(/\/app\/stock\/goods-received\/MAT-PR-RET-\d{4}-\d+$/);
});

test("a purchase order number typed on the phone opens its receipt", async ({ page, request }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await newAdmin(page, request);
	const order = await seed(page, request);
	await page.goto("/app/stock/receive");
	await page.getByRole("button", { name: "Type the PO number" }).click();
	await page.getByLabel("PO number").fill("PUR-ORD-0000-99999");
	await page.getByRole("button", { name: "Open order" }).click();
	await expect(page.getByText("There is no purchase order PUR-ORD-0000-99999.").first()).toBeVisible();
	await page.getByLabel("PO number").fill(order);
	await page.getByRole("button", { name: "Open order" }).click();
	await expect(page).toHaveURL(new RegExp(`/app/stock/receive/${order}$`));
});
