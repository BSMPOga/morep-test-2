import { expect, test } from "@playwright/test";
import { newAdmin } from "./support/ui";

test("the approvals inbox is empty without the inbox flag and shows the design's items with it", async ({
	page,
	request,
}) => {
	await newAdmin(page, request);
	await page.goto("/app/home/approvals?flags=");
	await expect(page.getByRole("heading", { name: "Waiting on you" })).toBeVisible();
	await expect(page.getByText("Nothing waits on you")).toBeVisible();

	await page.goto("/app/home/approvals?flags=inbox");
	await expect(page.getByText("PO-2026-00143")).toBeVisible();
	await expect(page.getByRole("button", { name: "Send to Claire" })).toBeVisible();
	await page.getByRole("button", { name: "Approve", exact: true }).first().click();
	await expect(page.locator("article", { hasText: "MR-2026-00412" })).toBeHidden();
});
