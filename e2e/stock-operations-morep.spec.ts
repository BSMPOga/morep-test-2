import { expect, test, type APIRequestContext } from "@playwright/test";
import { newAdmin } from "./support/ui";
import { PASSWORD } from "./support/ui";

// The stock-operations screens of the Morep shell on the real API: pick an order, dispatch it, and inspect goods.
// The data is made through the API; the screens are driven by the browser.
const API = `http://localhost:${process.env.E2E_API_PORT ?? "3000"}`;
const today = () => new Date().toISOString().slice(0, 10);

async function tokenFor(request: APIRequestContext, email: string): Promise<string> {
	const res = await request.post(`${API}/auth/login`, { data: { email, password: PASSWORD } });
	return (await res.json()).accessToken as string;
}

function client(request: APIRequestContext, token: string) {
	const headers = { authorization: `Bearer ${token}` };
	const send = async <T>(method: "get" | "post" | "put", path: string, data?: object): Promise<T> => {
		const res = await request[method](`${API}${path}`, { headers, ...(data ? { data } : {}) });
		expect(res.status(), `${method} ${path}: ${await res.text()}`).toBeLessThan(300);
		return (await res.json()) as T;
	};
	const ids = async (doctype: string) => {
		const options = await send<{ id: string; name: string }[]>(
			"get",
			`/masters/${doctype}/options?limit=200&offset=0`,
		);
		return (name: string) => options.find((o) => o.name === name)!.id;
	};
	const master = (doctype: string, body: object) => send<{ id: string }>("post", `/masters/${doctype}`, body);
	const draft = async (doctype: string, body: object) => {
		const made = await send<{ name: string; id: string }>("post", `/documents/${doctype}`);
		await send("put", `/documents/${doctype}/${made.name}`, body);
		return made;
	};
	const submit = (doctype: string, name: string) => send("post", `/documents/${doctype}/${name}/submit`);
	return { send, ids, master, draft, submit };
}

test("a sales order is picked, then dispatched, on the real API", async ({ page, request }) => {
	const email = await newAdmin(page, request);
	const api = client(request, await tokenFor(request, email));
	const [uom, group, warehouse] = await Promise.all([
		api.ids("UOM"),
		api.ids("Item Group"),
		api.ids("Warehouse"),
	]);
	const supplier = await api.master("Supplier", { supplierName: "Acme Supplies" });
	const customer = await api.master("Customer", { customerName: "Maple Ridge Homes" });
	const item = await api.master("Item", {
		itemCode: "CEM-40",
		itemGroupId: group("Products"),
		stockUomId: uom("Nos"),
	});
	const stores = warehouse("Stores");
	const receipt = await api.draft("Purchase Receipt", {
		supplierId: supplier.id,
		postingDate: today(),
		items: [{ itemId: item.id, qty: "20", rate: "50", warehouseId: stores }],
	});
	await api.submit("Purchase Receipt", receipt.name);
	const order = await api.draft("Sales Order", {
		customerId: customer.id,
		transactionDate: today(),
		deliveryDate: today(),
		items: [{ itemId: item.id, qty: "8", rate: "100", warehouseId: stores }],
	});
	await api.submit("Sales Order", order.name);
	const pick = await api.send<{ name: string }>(
		"post",
		`/documents/Pick%20List/from/Sales%20Order/${order.name}`,
		{},
	);

	await page.goto(`/app/stock/pick/${pick.name}`);
	await expect(
		page.getByRole("heading", { name: new RegExp(`Pick ${order.name} · Maple Ridge Homes`) }),
	).toBeVisible();
	await expect(page.getByText("8 to go")).toBeVisible();
	// Nothing picked yet: Pick done waits. Too much is refused on the field.
	await expect(page.getByRole("button", { name: "Pick done" })).toBeDisabled();
	const picked = page.getByLabel("Picked CEM-40", { exact: true });
	await picked.fill("9");
	await expect(page.getByText("Picked cannot be more than 8.")).toBeVisible();
	await picked.fill("5");
	await expect(page.getByText("3 to go")).toBeVisible();
	await expect(page.getByRole("button", { name: "Pick done" })).toBeDisabled();
	await picked.fill("8");
	await page.getByRole("button", { name: "Pick done" }).click();
	await expect(page.locator("[data-pattern=next-step]")).toContainText(`${pick.name} is picked.`);

	await page.getByRole("link", { name: "Dispatch to the customer" }).click();
	await expect(page).toHaveURL(/\/app\/stock\/dispatch\/MAT-DN-\d{4}-\d+$/);
	await expect(page.getByRole("heading", { name: "Dispatch to Maple Ridge Homes" })).toBeVisible();
	await expect(page.getByText("Not sent yet").first()).toBeVisible();
	await page.getByRole("button", { name: "Dispatch", exact: true }).click();
	await expect(page.locator("[data-pattern=next-step]")).toContainText("on its way to Maple Ridge Homes");
	await expect(page.getByRole("link", { name: "Invoice what was dispatched" })).toBeVisible();
});

test("an incoming inspection is accepted from its readings", async ({ page, request }) => {
	const email = await newAdmin(page, request);
	const api = client(request, await tokenFor(request, email));
	const [uom, group, warehouse] = await Promise.all([
		api.ids("UOM"),
		api.ids("Item Group"),
		api.ids("Warehouse"),
	]);
	const customer = await api.master("Customer", { customerName: "Ada Retail" });
	const moisture = await api.master("Quality Inspection Parameter", { parameter: "Moisture content" });
	const template = await api.master("Quality Inspection Template", {
		templateName: "Lumber visual",
		parameters: [{ parameterId: moisture.id, numeric: true, minValue: "0", maxValue: "19" }],
	});
	const item = await api.master("Item", {
		itemCode: "LUM-2x4",
		itemGroupId: group("Products"),
		stockUomId: uom("Nos"),
		inspectionRequiredBeforeDelivery: true,
		qualityInspectionTemplateId: template.id,
	});
	const note = await api.draft("Delivery Note", {
		customerId: customer.id,
		postingDate: today(),
		items: [{ itemId: item.id, qty: "1", rate: "10", warehouseId: warehouse("Stores") }],
	});
	const inspection = await api.draft("Quality Inspection", {
		referenceType: "Delivery Note",
		referenceId: note.id,
		itemId: item.id,
		reportDate: today(),
		sampleSize: "5",
	});

	await page.goto(`/app/stock/quality/inspect?id=${inspection.name}`);
	await expect(page.getByRole("heading", { name: /Inspect LUM-2x4 from/ })).toBeVisible();
	await expect(page.getByText("Waiting on you")).toBeVisible();
	await expect(page.getByText("Template: Lumber visual · 5 samples")).toBeVisible();
	const reading = page.getByLabel("Reading for Moisture content");
	// A reading outside the spec fails the check and blocks Accept.
	await reading.fill("25");
	await expect(page.getByText("Rejected", { exact: true }).first()).toBeVisible();
	await expect(page.getByRole("button", { name: "Accept batch" })).toBeDisabled();
	await reading.fill("14");
	await expect(page.getByText("Pass", { exact: true })).toBeVisible();
	await page.getByRole("button", { name: "Accept batch" }).click();
	await expect(page.locator("[data-pattern=next-step]")).toContainText("is accepted.");
});
