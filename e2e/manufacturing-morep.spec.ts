import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { newAdmin } from "./support/ui";

// Manufacturing package (Figma pages 12 and 18) on the real API: plan and release, finish, a job card's output,
// a stop report and a BOM. Data is made through the API with the signed-in admin's token.
const API = `http://localhost:${process.env.E2E_API_PORT ?? "3000"}`;

async function token(page: Page): Promise<string> {
	const raw = await page.evaluate(() => localStorage.getItem("morep.session"));
	return (JSON.parse(raw ?? "{}") as { accessToken: string }).accessToken;
}

type Json = Record<string, unknown>;
function client(request: APIRequestContext, accessToken: string) {
	const headers = { authorization: `Bearer ${accessToken}` };
	const call = async (method: "get" | "post" | "put", path: string, data?: Json): Promise<Json> => {
		const response = await request[method](`${API}${path}`, { headers, data });
		expect(response.ok(), `${method} ${path}: ${await response.text()}`).toBeTruthy();
		return (await response.json()) as Json;
	};
	return {
		get: (path: string) => call("get", path),
		post: (path: string, data?: Json) => call("post", path, data),
		put: (path: string, data?: Json) => call("put", path, data),
		list: async (path: string) => {
			const response = await request.get(`${API}${path}`, { headers });
			return (await response.json()) as { id: string; name: string }[];
		},
	};
}

async function seed(page: Page, request: APIRequestContext) {
	const api = client(request, await token(page));
	const option = async (doctype: string, name: string) => {
		const rows = await api.list(
			`/masters/${doctype.replace(" ", "%20")}/options?limit=100&q=${encodeURIComponent(name)}`,
		);
		const found = rows.find((row) => row.name === name || row.name.startsWith(name));
		if (!found) throw new Error(`${doctype} ${name} not in ${rows.map((row) => row.name).join(", ")}`);
		return found.id;
	};
	const [stores, wip, finished, nos, group] = await Promise.all([
		option("Warehouse", "Stores"),
		option("Warehouse", "Work In Progress"),
		option("Warehouse", "Finished Goods"),
		option("UOM", "Unit"),
		api.list("/masters/Item%20Group/options?limit=50").then((rows) => rows[0].id),
	]);
	const item = async (code: string) =>
		(
			(await api.post("/masters/Item", { itemCode: code, itemGroupId: group, stockUomId: nos })) as {
				id: string;
			}
		).id;
	const [leg, table] = [await item("LEG-1"), await item("TABLE-1")];
	const station = (
		(await api.post("/masters/Workstation", { workstationName: "Saw", hourRateLabour: "60" })) as {
			id: string;
		}
	).id;
	const operation = (
		(await api.post("/masters/Operation", { operationName: "Cut", workstationId: station })) as { id: string }
	).id;

	// Four legs in stock (a material receipt).
	const receipt = (await api.post("/documents/Stock%20Entry")) as { name: string };
	await api.put(`/documents/Stock%20Entry/${receipt.name}`, {
		purpose: "Material Receipt",
		postingDate: new Date().toISOString().slice(0, 10),
		items: [{ itemId: leg, tWarehouseId: stores, qty: "40", basicRate: "25" }],
	});
	await api.post(`/documents/Stock%20Entry/${receipt.name}/submit`);

	// A table is four legs and a 30-minute cut.
	const bom = (await api.post("/documents/BOM")) as { name: string };
	await api.put(`/documents/BOM/${bom.name}`, {
		itemId: table,
		quantity: "1",
		isActive: true,
		isDefault: true,
		withOperations: true,
		rmCostAsPer: "Valuation Rate",
		items: [{ itemId: leg, qty: "4" }],
		operations: [{ operationId: operation, workstationId: station, timeInMins: "30" }],
		scrapItems: [],
	});
	const submittedBom = (await api.post(`/documents/BOM/${bom.name}/submit`)) as { id: string };

	const workOrder = async (qty: string) => {
		const doc = (await api.post("/documents/Work%20Order")) as { name: string };
		await api.put(`/documents/Work%20Order/${doc.name}`, {
			productionItemId: table,
			bomId: submittedBom.id,
			qty,
			plannedStartDate: new Date().toISOString().slice(0, 10),
			sourceWarehouseId: stores,
			wipWarehouseId: wip,
			fgWarehouseId: finished,
		});
		return doc.name;
	};
	return { api, workOrder, bom: bom.name, station, leg };
}

test("plan, release, run a job card, finish a work order and report a stop", async ({ page, request }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await newAdmin(page, request);
	const { api, workOrder, station } = await seed(page, request);
	const ready = await workOrder("2");
	const short = await workOrder("50"); // needs 200 legs, only 40 on hand

	// MFG.1.1 Plan what to make: one ready, one short; the Release button counts the ready one.
	await page.goto("/app/production/plan");
	await expect(page.getByRole("heading", { level: 1 })).toContainText("Production schedule");
	await expect(page.getByRole("link", { name: ready })).toBeVisible();
	await expect(page.getByText("1 material short")).toBeVisible();
	await expect(page.getByRole("button", { name: "Release 1 work order" })).toBeEnabled();

	// MFG.1.2 the short order cannot start: Release is disabled and the shortage is explained.
	await page.getByRole("link", { name: short }).click();
	await expect(page.getByRole("heading", { level: 1 })).toContainText(`${short} cannot start`);
	await expect(page.getByText(/Material short: .*LEG-1/)).toBeVisible();
	await expect(page.getByRole("button", { name: "Release", exact: true })).toBeDisabled();

	// MFG.1.2 the ready order is released.
	await page.goto(`/app/production/work-orders/${ready}/release`);
	await page.getByRole("button", { name: "Release", exact: true }).click();
	await expect(page.locator("[data-pattern=next-step]")).toContainText(`${ready} released`);

	// Material to the line, then MFG.2.2 Finish: the Manufacture entry posts and the order is done.
	const transfer = (await api.post(`/documents/Stock%20Entry/from/Work%20Order/${ready}`, {
		purpose: "Material Transfer for Manufacture",
	})) as { name: string };
	await api.post(`/documents/Stock%20Entry/${transfer.name}/submit`);
	await page.goto(`/app/production/work-orders/${ready}/finish`);
	await page.getByRole("button", { name: "Finish 2" }).click();
	await expect(page.locator("[data-pattern=next-step]")).toContainText("MAT-STE-");
	await expect(page.getByRole("heading", { level: 1 })).toContainText(`${ready} finished`);

	// MFG.2.1 Watch the line lists the workstations.
	await page.goto("/app/production/shop-floor");
	await expect(page.getByRole("heading", { level: 1 })).toContainText("Shop floor now");

	// PHONE.6.1 Record output: the work order's job card, from the API, is completed in one step.
	const open = (await api.get(`/documents/Job%20Card/page?docstatus=0&limit=5`)) as unknown as {
		rows: { name: string }[];
	};
	const card = open.rows[0]?.name;
	expect(card).toBeTruthy();
	await page.goto(`/app/production/job-cards/${card}`);
	await expect(page.getByRole("heading", { level: 1 })).toContainText(card);
	await page.getByLabel("Good", { exact: true }).fill("5");
	await expect(page.getByText(/is more than the job quantity/)).toBeVisible();
	await page.getByLabel("Good", { exact: true }).fill("2");
	await page.getByRole("button", { name: /Record 2 done/ }).click();
	await expect(page.getByText("Done", { exact: true }).first()).toBeVisible();

	// PHONE.7.1 Report a stop.
	await page.goto(`/app/production/stops/new?workstation=${station}`);
	await expect(page.getByRole("heading", { level: 1 })).toContainText("Saw stopped");
	await page.getByLabel("What happened").fill("Blade jammed");
	await page.getByRole("button", { name: "Send report" }).click();
	await expect(page.locator("[data-pattern=next-step]")).toContainText("reported");
});

test("subcontracting and a bill of materials", async ({ page, request }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await newAdmin(page, request);
	const { bom } = await seed(page, request);

	// MFG.4.1 The BOM made through the API shows with its materials and operations.
	await page.goto(`/app/production/boms/new?bom=${bom}`);
	await expect(page.getByRole("heading", { level: 1 })).toContainText("BOM for TABLE-1");
	await expect(page.getByRole("cell", { name: "LEG-1" })).toBeVisible();
	await expect(page.getByRole("cell", { name: "Cut" })).toBeVisible();

	// MFG.4.1 The form asks for what is missing.
	await page.goto("/app/production/boms/new");
	await page.getByRole("button", { name: "Save and activate BOM" }).click();
	await expect(page.getByRole("heading", { level: 1 })).toContainText("Define how a product is made");

	// MFG.3.1 / 3.2 No subcontracting order yet: the empty states.
	await page.goto("/app/production/subcontracting/send");
	await expect(page.getByText("Nothing is out with a subcontractor")).toBeVisible();
	await page.goto("/app/production/subcontracting/receive");
	await expect(page.getByText("Nothing to receive")).toBeVisible();
});
