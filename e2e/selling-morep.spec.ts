import { expect, test, type Page } from "@playwright/test";
import { newAdmin } from "./support/ui";

// The Morep selling screens on the real API: a quote becomes an order, an invoice and a credit note.

async function createMaster(page: Page, path: string, field: string, value: string) {
	await page.goto(path);
	await page.getByRole("button", { name: "Create" }).click();
	await expect(page).toHaveURL(new RegExp(`${path}/new$`));
	await page.getByLabel(field, { exact: true }).fill(value);
	await page.getByRole("button", { name: "Save" }).click();
	await expect(page).toHaveURL(new RegExp(`${path}/[0-9a-f-]{36}$`));
}

// Morep link fields are comboboxes with server search.
async function pick(page: Page, label: string, text: string) {
	const field = page.getByLabel(label, { exact: true });
	await field.click();
	await field.fill(text);
	await page.getByRole("option", { name: text }).first().click();
}

test("quote, sales order, customer invoice and credit note in the Morep screens", async ({
	page,
	request,
}) => {
	await newAdmin(page, request);
	await createMaster(page, "/desk/customer", "Customer Name", "Maple Ridge");
	await createMaster(page, "/desk/item", "Item Code", "KIT-1");

	// O2C.1.1 quote
	await page.goto("/app/sales/quotes/new");
	await pick(page, "Customer", "Maple Ridge");
	await page.getByRole("button", { name: "Add Row" }).first().click();
	await pick(page, "Item, line 1", "KIT-1");
	await page.getByLabel("Quantity, line 1").fill("4");
	await page.getByLabel("Rate, line 1").fill("25");
	await page.getByRole("button", { name: "Send quote" }).click();
	await expect(page.getByText("Grand Total", { exact: true })).toBeVisible();
	await expect(page.getByText("100.00", { exact: true }).last()).toBeVisible();
	await expect(page.getByRole("heading", { name: "Quote for Maple Ridge" })).toBeVisible();

	// O2C.1.2 order from the quote
	await page.getByRole("link", { name: "Turn into sales order" }).click();
	await expect(page).toHaveURL(/\/app\/sales\/orders\/new\?quote=SAL-QTN-/);
	await pick(page, "Set Target Warehouse", "Stores");
	await page.getByRole("button", { name: "Confirm order" }).click();

	// O2C.1.3 confirmed
	await expect(page).toHaveURL(/\/app\/sales\/orders\/SAL-ORD-[\d-]+$/);
	await expect(page.getByRole("heading", { name: /confirmed/ })).toBeVisible();

	// O2C.3.2 invoice
	await page.getByRole("button", { name: "Invoice this order" }).click();
	await expect(page).toHaveURL(/\/app\/sales\/invoices\/new\?id=ACC-SINV-/);
	await page.getByRole("button", { name: "Send invoice" }).click();
	await expect(page.getByText("sent to Maple Ridge")).toBeVisible();

	// O2C.5 return and credit
	await page.goto("/app/sales/returns/new");
	await pick(page, "Customer invoice", "ACC-SINV");
	await page.getByLabel("Returned KIT-1").fill("1");
	await page.getByRole("button", { name: "Accept return and credit" }).click();
	await expect(page).toHaveURL(/\/app\/sales\/credits\/ACC-SINV-RET-/);
	await expect(page.getByRole("heading", { name: /issued/ })).toBeVisible();
	await expect(page.getByText("Credit NGN 25.00 applied")).toBeVisible();
});
