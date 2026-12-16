import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/vue";
import { createMemoryHistory, createRouter } from "vue-router";
import { apiRequest } from "../../api/client";
import ReportRun from "../reports/ReportRun.vue";
import { routes } from "./routes";

vi.mock("../../api/client", async (original) => ({
	...(await original<typeof import("../../api/client")>()),
	apiRequest: vi.fn(),
}));

const HEADERS: [string, string, string[]][] = [
	[
		"/app/stock/overview",
		"/stock/balance",
		[
			"Item",
			"Warehouse",
			"Opening Qty",
			"Opening Value",
			"In Qty",
			"In Value",
			"Out Qty",
			"Out Value",
			"Balance Qty",
			"Balance Value",
			"Valuation Rate",
		],
	],
	[
		"/app/stock/ledger",
		"/stock/ledger",
		[
			"Date",
			"Voucher Type",
			"Voucher No",
			"Item",
			"Warehouse",
			"Batch",
			"Qty",
			"Valuation Rate",
			"Value Change",
			"Balance Qty",
			"Balance Value",
		],
	],
	[
		"/app/stock/ageing",
		"/stock/ageing",
		["Item", "Warehouse", "Qty", "Value", "Average Age", "0-30", "31-60", "61-90", "90+"],
	],
	[
		"/app/stock/projected",
		"/stock/projected",
		["Item", "Warehouse", "Actual Qty", "Ordered Qty", "Reserved Qty", "Projected Qty"],
	],
];

async function open(path: string) {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [
			{ path: "/app", children: routes },
			{ path: "/app/reports", component: { template: "<div />" } },
		],
	});
	await router.push(path);
	await router.isReady();
	return render(ReportRun, { global: { plugins: [router] } });
}

describe("stock reports", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	it.each(HEADERS)("%s reads %s and shows its columns", async (path, endpoint, headers) => {
		vi.mocked(apiRequest).mockResolvedValue([{ item: "CEMENT-40", warehouse: "Stores" }]);
		await open(path);

		expect(await screen.findByRole("cell", { name: "CEMENT-40" })).toBeTruthy();
		expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent?.trim())).toEqual(headers);
		expect(String(vi.mocked(apiRequest).mock.calls[0][0]).split("?")[0]).toBe(endpoint);
		expect(screen.getByLabelText("Item")).toBeTruthy();
		expect(screen.getByLabelText("Warehouse")).toBeTruthy();
		expect(screen.queryByRole("link", { name: "All reports" })).toBeNull();
	});

	it("the overview keeps its own title", async () => {
		vi.mocked(apiRequest).mockResolvedValue([]);
		await open("/app/stock/overview");
		expect(await screen.findByRole("heading", { name: "Stock overview" })).toBeTruthy();
	});
});
