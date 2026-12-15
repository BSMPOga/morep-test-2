import { expect, test } from "@playwright/test";
import { newAdmin } from "./support/ui";

// The Morep assets screens (Figma FA.*, MNT.1, PHONE.7.2) on the real API, for a new company with no assets.
test("the assets screens start their flows on the real API", async ({ page, request }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await newAdmin(page, request);

	// FA.1.1 the register is empty, and offers the two ways forward.
	await page.goto("/app/assets");
	await expect(page.getByRole("heading", { level: 1, name: "Assets" })).toBeVisible();
	await expect(page.getByText("No assets yet")).toBeVisible();
	await expect(page.getByRole("link", { name: "Register an asset" })).toBeVisible();

	// FA.1.3 depreciation: nothing is due, and the result says so.
	await page.getByRole("link", { name: /^Run .* depreciation$/ }).click();
	await expect(page).toHaveURL(/\/app\/assets\/depreciation$/);
	await page.getByRole("button", { name: "Post depreciation" }).click();
	await expect(page.getByText("Nothing was due")).toBeVisible();
	await expect(page.getByRole("link", { name: "Back to assets" })).toBeVisible();

	// FA.1.2 an asset starts from a supplier invoice; Continue waits for one.
	await page.goto("/app/assets/new");
	await expect(page.getByRole("heading", { level: 1, name: "Register an asset" })).toBeVisible();
	await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();

	// FA.2.1 a repair needs an asset: the server's field error shows under the field.
	await page.goto("/app/assets/repairs/new");
	await page.getByRole("button", { name: "Log repair" }).click();
	await expect(page.locator("[data-field-error]").first()).toBeVisible();

	// FA.2.2 an unknown asset cannot be sold or scrapped.
	await page.goto("/app/assets/ACC-ASS-2026-99999/dispose");
	await expect(page.getByRole("button", { name: "Sell", exact: true })).toHaveCount(0);

	// MNT.1.1 / MNT.1.2 nothing planned; the visit screen still loads.
	await page.goto("/app/assets/maintenance");
	await expect(page.getByRole("heading", { level: 1, name: "Maintenance this week" })).toBeVisible();
	await expect(page.getByText("Nothing to maintain this week")).toBeVisible();
	await page.goto("/app/assets/maintenance/visits/new");
	await expect(page.getByRole("button", { name: "Mark done" })).toBeDisabled();

	// PHONE.7.2 an unknown stop is not found.
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/app/assets/stops/ACC-ASR-2026-99999");
	await expect(page.getByRole("button", { name: "Back in use" })).toHaveCount(0);
});
