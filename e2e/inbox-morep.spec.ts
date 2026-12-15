import { expect, test } from "@playwright/test";
import { newAdmin } from "./support/ui";

test("the draft inbox is empty without sample data and keeps unsupported approval actions unavailable", async ({
	page,
	request,
}) => {
	await newAdmin(page, request);
	await page.goto("/app/home/approvals?flags=");
	await expect(page.getByRole("heading", { name: "Drafts to submit" })).toBeVisible();
	await expect(page.getByText("No drafts to submit")).toBeVisible();

	await page.goto("/app/home/approvals?flags=inbox");
	await expect(page.getByText("PO-2026-00143")).toBeVisible();
	await expect(page.getByRole("button", { name: "Send to Claire" })).toHaveCount(0);
	await expect(page.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);
	await expect(page.getByText("Sample approval cards are read-only.")).toBeVisible();
});
