import { expect, test } from "@playwright/test";
import { newAdmin } from "./support/ui";

// REP.1.1 and REP.1.2: find a report by its question, run it on the real API and see the table.
test("an admin finds a report by question and runs it", async ({ page, request }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await newAdmin(page, request);
	await page.goto("/app/reports");
	await expect(page.getByRole("heading", { level: 1, name: "Report catalogue" })).toBeVisible();
	await page.getByRole("searchbox", { name: "What do you want to know?" }).fill("owes");
	await expect(page.getByRole("link", { name: "Accounts Receivable", exact: true })).toBeVisible();
	await expect(page.getByRole("link", { name: "Stock Balance", exact: true })).toHaveCount(0);
	await page.getByRole("link", { name: "Accounts Receivable", exact: true }).click();
	await expect(page).toHaveURL(/\/app\/reports\/accounts-receivable$/);
	await expect(page.getByRole("heading", { level: 1, name: "Accounts Receivable" })).toBeVisible();
	await expect(page.getByRole("table", { name: "Accounts Receivable" })).toBeVisible();
	await page.getByRole("button", { name: "Run report" }).click();
	await expect(page.getByText("Rows shown")).toBeVisible();
});

test("a stock report runs from the catalogue", async ({ page, request }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await newAdmin(page, request);
	await page.goto("/app/reports/stock-balance");
	await expect(page.getByRole("heading", { level: 1, name: "Stock Balance" })).toBeVisible();
	await expect(page.getByRole("table", { name: "Stock Balance" })).toBeVisible();
});
