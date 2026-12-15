import { expect, test } from "@playwright/test";
import { newAdmin } from "./support/ui";

// The Morep shell (Figma IA.1): sign-in lands on the persona home; the rail, module menu, Go to (Ctrl+K), the
// account menu and an unbuilt job's "Not available yet" screen work; the classic desk is under Advanced.
test("a signed-in admin uses the Morep shell", async ({ page, request }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await newAdmin(page, request);
	await page.goto("/app/home");
	await expect(page.getByRole("heading", { level: 1 })).toContainText(
		/Good (morning|afternoon|evening), Ada/,
	);
	const rail = page.getByRole("navigation", { name: "Modules" });
	await expect(rail.getByRole("img", { name: "Morep" })).toBeVisible();
	await expect(rail.getByRole("button", { name: "Account menu" })).toHaveCount(0);
	await expect(
		page.getByRole("navigation", { name: "Home" }).getByRole("button", { name: /Morep Demo/ }),
	).toBeVisible();
	for (const label of ["Home", "Buying", "Stock", "Sales", "Finance", "Reports", "Settings"]) {
		await expect(rail.getByRole("link", { name: label, exact: true })).toBeVisible();
	}

	await rail.getByRole("link", { name: "Buying", exact: true }).click();
	await expect(
		page.getByRole("navigation", { name: "Buying" }).getByRole("link", { name: "Purchase orders" }),
	).toBeVisible();

	await page.keyboard.press("Control+k");
	const palette = page.getByRole("dialog");
	await palette.getByRole("textbox", { name: "Go to" }).fill("close the");
	await palette.getByRole("option", { name: /Close the month/ }).click();
	await expect(page).toHaveURL(/\/app\/finance\/close$/);
	await expect(page.getByText(/is not available yet/)).toBeVisible();

	await page.getByRole("button", { name: "Account menu" }).click();
	await page.getByRole("menuitem", { name: "Advanced (classic desk)" }).click();
	await expect(page).toHaveURL(/\/desk\/setup$/);
});

test("at 1280 the module menu opens as a flyout from the rail (IA.1.2)", async ({ page, request }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	await newAdmin(page, request);
	await page.goto("/app/home");
	const rail = page.getByRole("navigation", { name: "Modules" });
	await rail.getByRole("button", { name: "Stock", exact: true }).click();
	await expect(rail.getByRole("button", { name: "Stock", exact: true })).toHaveAttribute(
		"aria-expanded",
		"true",
	);
	await page.getByRole("navigation", { name: "Stock" }).getByRole("link", { name: "Move stock" }).click();
	await expect(page).toHaveURL(/\/app\/stock\/move$/);
	await expect(page.getByRole("navigation", { name: "Stock" })).toBeHidden();
});

test("at tablet width the company switcher sits in the top bar", async ({ page, request }) => {
	await page.setViewportSize({ width: 1180, height: 820 });
	await newAdmin(page, request);
	await page.goto("/app/home");
	const rail = page.getByRole("navigation", { name: "Modules" });
	await expect(rail.getByRole("img", { name: "Morep" })).toBeVisible();
	await expect(rail.getByRole("button", { name: /Morep Demo/ })).toHaveCount(0);
	await expect(page.getByRole("banner").getByRole("button", { name: /Morep Demo/ })).toBeVisible();
	await rail.getByRole("button", { name: "Stock", exact: true }).click();
	await expect(
		page.getByRole("navigation", { name: "Stock" }).getByRole("button", { name: /Morep Demo/ }),
	).toHaveCount(0);
});
