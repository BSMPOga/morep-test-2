import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { newAdmin } from "./support/ui";

// The projects package on the real API: bill a project's submitted hours (PRJ.1.3), log time from a phone
// (PHONE.5.1) and approve a timesheet (PRJ.1.2).
const API = `http://localhost:${process.env.E2E_API_PORT ?? "3000"}`;

async function token(page: Page): Promise<string> {
	const raw = await page.evaluate(() => localStorage.getItem("morep.session"));
	return (JSON.parse(raw ?? "{}") as { accessToken: string }).accessToken;
}

async function call<T>(
	request: APIRequestContext,
	jwt: string,
	method: string,
	path: string,
	data?: unknown,
) {
	const response = await request.fetch(`${API}${path}`, {
		method,
		data,
		headers: { authorization: `Bearer ${jwt}` },
	});
	expect(response.ok(), `${method} ${path}: ${await response.text()}`).toBeTruthy();
	return (await response.json()) as T;
}

async function firstId(request: APIRequestContext, jwt: string, doctype: string) {
	const page = await call<{ rows: { id: string; isGroup?: boolean }[] }>(
		request,
		jwt,
		"GET",
		`/masters/${doctype}/page?limit=50`,
	);
	return (page.rows.find((r) => !r.isGroup) ?? page.rows[0]!).id;
}

interface Seed {
	jwt: string;
	projectId: string;
	timesheet: string;
	activityTypeId: string;
}

// A customer's project with an hour of billable time, on a timesheet that is either submitted or left as a draft.
async function seed(request: APIRequestContext, jwt: string, submit: boolean, suffix: string): Promise<Seed> {
	const customer = await call<{ id: string }>(request, jwt, "POST", "/masters/Customer", {
		customerName: `Maple Ridge ${suffix}`,
		customerGroupId: await firstId(request, jwt, "Customer Group"),
	});
	await call(request, jwt, "POST", "/masters/Item", {
		itemCode: `SVC-${suffix}`,
		itemName: `Site service ${suffix}`,
		itemGroupId: await firstId(request, jwt, "Item Group"),
		stockUomId: await firstId(request, jwt, "UOM"),
		isStockItem: false,
		isSalesItem: true,
	});
	const activity = await call<{ id: string }>(request, jwt, "POST", "/masters/Activity Type", {
		activityType: `Framing ${suffix}`,
		costingRate: "20",
		billingRate: "40",
	});
	const employee = await call<{ id: string }>(request, jwt, "POST", "/masters/Employee", {
		firstName: "Ken",
		lastName: suffix,
		status: "Active",
	});
	const project = await call<{ id: string }>(request, jwt, "POST", "/masters/Project", {
		projectName: `Vaughan townhomes ${suffix}`,
		customerId: customer.id,
	});
	const draft = await call<{ name: string }>(request, jwt, "POST", "/documents/Timesheet");
	await call(request, jwt, "PUT", `/documents/Timesheet/${draft.name}`, {
		employeeId: employee.id,
		timeLogs: [
			{
				activityTypeId: activity.id,
				fromTime: "2026-12-07T09:00",
				toTime: "2026-12-07T10:00",
				projectId: project.id,
				isBillable: true,
			},
		],
	});
	if (submit) await call(request, jwt, "POST", `/documents/Timesheet/${draft.name}/submit`);
	return { jwt, projectId: project.id, timesheet: draft.name, activityTypeId: activity.id };
}

test("a project's submitted hours are billed with a draft invoice", async ({ page, request }) => {
	await newAdmin(page, request);
	const s = await seed(request, await token(page), true, "A");
	await page.goto(`/app/projects/${s.projectId}`);
	await expect(page.getByRole("heading", { name: /Vaughan townhomes A/ })).toBeVisible();
	await page.getByRole("link", { name: "Bill milestone" }).click();
	await expect(page).toHaveURL(new RegExp(`/app/projects/${s.projectId}/bill$`));
	await expect(page.getByText(s.timesheet, { exact: true })).toBeVisible();
	await expect(page.getByRole("button", { name: "Create invoice" })).toBeDisabled();
	await page.getByLabel(/Service item to invoice/).fill("SVC-A");
	await page.getByRole("option", { name: /SVC-A/ }).click();
	await page.getByRole("button", { name: "Create invoice" }).click();
	await expect(page.locator("[data-pattern=next-step]")).toContainText("Created draft invoice");
});

test("billing is blocked while a billable timesheet is still a draft", async ({ page, request }) => {
	await newAdmin(page, request);
	const s = await seed(request, await token(page), false, "B");
	await page.goto(`/app/projects/${s.projectId}/bill`);
	await expect(page.getByText(`Timesheet ${s.timesheet} is not submitted`)).toBeVisible();
	await expect(page.getByRole("button", { name: "Create invoice" })).toBeDisabled();
});

test("a draft timesheet is approved, which submits it", async ({ page, request }) => {
	await newAdmin(page, request);
	const s = await seed(request, await token(page), false, "C");
	await page.goto("/app/projects/time/approve");
	await expect(page.getByRole("cell", { name: "Ken C" })).toBeVisible();
	await page.getByRole("button", { name: /Approve 1\.0 h/ }).click();
	await expect(page.locator("[data-pattern=next-step]")).toContainText("Approved 1 timesheet");
	const sheet = await call<{ docstatus: number }>(
		request,
		s.jwt,
		"GET",
		`/documents/Timesheet/${s.timesheet}`,
	);
	expect(sheet.docstatus).toBe(1);
});

test("time is logged from a phone and the day is submitted", async ({ page, request }) => {
	await newAdmin(page, request);
	const jwt = await token(page);
	const s = await seed(request, jwt, true, "D");
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/app/projects/time/new");
	await expect(page.getByText("No time logged today")).toBeVisible();
	await page.getByRole("button", { name: "Add time" }).click();
	await page.getByLabel(/Activity/).fill("Framing D");
	await page.getByRole("option", { name: /Framing D/ }).click();
	await page.getByLabel(/Hours/).fill("4.5");
	await page.getByRole("button", { name: "Save time" }).click();
	await expect(page.getByTestId("time-log")).toHaveCount(1);
	await expect(page.getByRole("button", { name: /Submit day \(4\.5 h\)/ })).toBeEnabled();
	await page.getByRole("button", { name: /Submit day/ }).click();
	await expect(page.locator("[data-pattern=next-step]")).toContainText("Day submitted");
	expect(s.activityTypeId).toBeTruthy();
});
