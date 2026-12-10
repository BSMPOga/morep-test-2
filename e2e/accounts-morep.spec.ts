import { expect, test } from "@playwright/test";
import { newAdmin } from "./support/ui";

// Accounts package (Figma P2P.4, O2C.4, R2R.1, R2R.2): each flow start opens on the real API of a fresh company.
test("a new company sees the empty states of the finance jobs", async ({ page, request }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await newAdmin(page, request);

	await page.goto("/app/finance/supplier-invoices");
	await expect(page.getByRole("heading", { level: 1, name: "Supplier invoices" })).toBeVisible();
	await expect(page.getByText("No invoices to process")).toBeVisible();

	await page.goto("/app/finance/collect");
	await expect(page.getByRole("heading", { level: 1, name: "Collections" })).toBeVisible();
	await expect(page.getByText("Nothing is overdue")).toBeVisible();

	await page.goto("/app/finance/bank-matching");
	await expect(page.getByRole("heading", { level: 1, name: "Bank matching" })).toBeVisible();
	await expect(page.getByText("Every bank line is matched")).toBeVisible();
});

test("posting an empty journal shows the server's field errors", async ({ page, request }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await newAdmin(page, request);
	await page.goto("/app/finance/journals/new");
	await expect(page.getByRole("heading", { level: 1, name: "Post a journal" })).toBeVisible();
	await page.getByRole("button", { name: "Post journal" }).click();
	await expect(page.getByText("Check the highlighted fields.")).toBeVisible();
	await expect(page.locator("[data-field-error]").first()).toBeVisible();
});

test("a draft supplier invoice that does not exist shows the empty state", async ({ page, request }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await newAdmin(page, request);
	await page.goto("/app/finance/supplier-invoices/ACC-PINV-0000-00000/match");
	await expect(page.getByText("This invoice was not found")).toBeVisible();
});
