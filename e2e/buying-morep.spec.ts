import { expect, test, type Page } from "@playwright/test";
import { newAdmin } from "./support/ui";

async function createMaster(page: Page, path: string, field: string, value: string) {
	await page.goto(path);
	await page.getByRole("button", { name: "Create" }).click();
	await expect(page).toHaveURL(new RegExp(`${path}/new$`));
	await page.getByLabel(field, { exact: true }).fill(value);
	await page.getByRole("button", { name: "Save" }).click();
	await expect(page).toHaveURL(new RegExp(`${path}/[0-9a-f-]{36}$`));
}

async function pick(page: Page, label: string, option: string) {
	const box = page.getByRole("combobox", { name: label }).first();
	await box.click();
	await box.fill(option);
	await page.getByRole("option", { name: option }).first().click();
}

test("a purchase order is made, sent for approval and approved on the Morep screens", async ({
	page,
	request,
}) => {
	await newAdmin(page, request);
	await createMaster(page, "/desk/supplier", "Supplier Name", "Lakeshore Supply");
	await createMaster(page, "/desk/item", "Item Code", "CEM-40");

	// P2P.2.1: nothing approved yet.
	await page.goto("/app/buying/ready-to-order");
	await expect(page.getByText("Nothing is waiting to be ordered")).toBeVisible();

	// P2P.2.3: create the order; the total follows the lines.
	await page.goto("/app/buying/purchase-orders/new");
	await expect(page.getByRole("heading", { name: "Create a purchase order" })).toBeVisible();
	await pick(page, "Supplier", "Lakeshore Supply");
	await page.getByLabel("Deliver by").fill("31 Dec 2026");
	await page.getByLabel("Deliver by").blur();
	await pick(page, "Ship to", "Stores");
	await pick(page, "Item", "CEM-40");
	await page.getByLabel("Qty").fill("10");
	await page.getByLabel("Rate").fill("50");
	await expect(page.getByTestId("po-total")).toContainText("500.00");
	await page.getByRole("button", { name: "Send for approval" }).click();
	await expect(page.locator('[data-pattern="next-step"]')).toContainText("Sent for approval");

	// P2P.2.4: the order, approved by the admin.
	await page.getByRole("link", { name: "Open the order" }).click();
	await expect(page.getByText("Pending Approval").first()).toBeVisible();
	await page.getByRole("button", { name: "Approve" }).click();
	await expect(page.getByText("To Receive and Bill").first()).toBeVisible();
});

test("the purchase order form shows the server's field errors and the other buying screens open", async ({
	page,
	request,
}) => {
	await newAdmin(page, request);
	await page.goto("/app/buying/purchase-orders/new");
	await page.getByRole("button", { name: "Send for approval" }).click();
	await expect(page.getByText("Check the highlighted fields.")).toBeVisible();
	await page.goto("/app/buying/supplier-credits/new");
	await expect(page.getByRole("heading", { name: "Book the supplier credit" })).toBeVisible();
	await page.goto("/app/buying/requests/new");
	await expect(page.getByRole("heading", { name: "Ask to buy something" })).toBeVisible();
	await page.goto("/app/buying/supplier-quotes/compare");
	await expect(page.getByText("No supplier quotes to compare")).toBeVisible();
	await page.goto("/app/home/my-requests");
	await expect(page.getByRole("heading", { name: "My requests" })).toBeVisible();
});
