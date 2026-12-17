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

async function open(path: string) {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [{ path: "/app", children: routes }],
	});
	await router.push(path);
	await router.isReady();
	return render(ReportRun, { global: { plugins: [router] } });
}

describe("manufacturing reports", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	it("runs a report from its Production route", async () => {
		vi.mocked(apiRequest).mockResolvedValue([{ workOrder: "MFG-WO-0001", item: "CHAIR" }]);
		await open("/app/production/reports/work-order-summary");
		expect(await screen.findByRole("cell", { name: "MFG-WO-0001" })).toBeTruthy();
		expect(vi.mocked(apiRequest).mock.calls[0][0]).toBe("/manufacturing/reports/work-order-summary");
		expect(screen.getByRole("heading", { name: "Work Order Summary", level: 1 })).toBeTruthy();
	});

	it("waits for the BOM before running a report that needs one", async () => {
		await open("/app/production/reports/bom-explorer");
		expect(await screen.findByText("Nothing to show for these filters")).toBeTruthy();
		expect(apiRequest).not.toHaveBeenCalledWith(expect.stringContaining("bom-explorer"), expect.anything());
	});
});
