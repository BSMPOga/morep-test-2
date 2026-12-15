import { expect, test } from "@playwright/test";
import { newAdmin } from "./support/ui";

// Setup package (SET.*): the four built screens start on the real API.
test("company setup saves the tax number, and the settings screens open", async ({ page, request }) => {
	await newAdmin(page, request);

	await page.goto("/app/settings/company");
	await expect(page.getByRole("heading", { name: /^Set up / })).toBeVisible();
	await page.getByLabel("Tax number").fill("HST-81234");
	await page.getByRole("button", { name: "Save" }).click();
	await expect(page.getByText("Company details saved.")).toBeVisible();
	await page.reload();
	await expect(page.getByLabel("Tax number")).toHaveValue("HST-81234");

	await page.goto("/app/settings/people");
	await expect(page.getByRole("heading", { name: "People and roles" })).toBeVisible();
	await expect(page.getByRole("button", { name: "Save access" })).toBeDisabled();
	await page.getByRole("table", { name: "People" }).getByRole("row").nth(1).click();
	await expect(page.getByRole("heading", { name: /^Person: / })).toBeVisible();

	await page.goto("/app/settings/modules");
	await expect(page.getByText("31 settings pages")).toBeVisible();
	await expect(
		page
			.getByRole("button", { name: "Open Accounts settings" })
			.or(page.getByRole("link", { name: "Open Accounts settings" })),
	).toBeVisible();

	await page.goto("/app/settings/setup-records");
	await expect(page.getByRole("heading", { name: "Setup records" })).toBeVisible();
	await expect(page.getByRole("link", { name: "Warehouse", exact: true })).toBeVisible();
});
