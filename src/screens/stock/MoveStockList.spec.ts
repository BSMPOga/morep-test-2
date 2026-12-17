import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/vue";
import { createMemoryHistory, createRouter } from "vue-router";
import { grants } from "../../modules/access/access";
import type { DocumentRow } from "../../modules/documents/documents.api";
import MoveStockList from "./MoveStockList.vue";
import { pageDocuments } from "../../modules/documents/documents.api";

vi.mock("../../modules/documents/documents.api", () => ({ pageDocuments: vi.fn() }));

const entry = (name: string, purpose: string, docstatus = 1): DocumentRow => ({
	id: name,
	doctype: "Stock Entry",
	name,
	docstatus,
	amendedFrom: null,
	createdAt: "2026-03-01T00:00:00Z",
	payload: { purpose, postingDate: "2026-03-01", items: [{}, {}] },
});

let pushed = "";
async function renderPage() {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [
			{ path: "/app/stock/move", component: MoveStockList },
			{ path: "/app/stock/move/new", component: { template: "<div />" } },
			{ path: "/app/stock/entries/:name", component: { template: "<div />" } },
		],
	});
	await router.push("/app/stock/move");
	await router.isReady();
	router.afterEach((to) => (pushed = to.fullPath));
	return render(MoveStockList, { global: { plugins: [router] } });
}

describe("MoveStockList", () => {
	beforeEach(() => {
		grants.value = [{ resource: "stock", actions: ["read", "create"] }];
		vi.mocked(pageDocuments).mockResolvedValue({
			rows: [entry("MAT-STE-0001", "Material Transfer"), entry("MAT-STE-0002", "Material Issue", 0)],
			total: 2,
		});
	});

	afterEach(() => {
		cleanup();
		grants.value = [];
		vi.clearAllMocks();
	});

	it("shows every movement with its purpose and status", async () => {
		await renderPage();

		expect(await screen.findByRole("cell", { name: "MAT-STE-0001" })).toBeTruthy();
		expect(screen.getByRole("cell", { name: "Material Transfer" })).toBeTruthy();
		expect(screen.getByRole("cell", { name: "Material Issue" })).toBeTruthy();
		expect(screen.getByText("Draft")).toBeTruthy();
		expect(screen.getByRole("link", { name: "Move stock" }).getAttribute("href")).toBe("/app/stock/move/new");
	});

	it("filters by purpose", async () => {
		await renderPage();
		await screen.findByRole("cell", { name: "MAT-STE-0001" });
		await fireEvent.update(screen.getByLabelText("Purpose"), "Material Issue");

		expect(screen.queryByRole("cell", { name: "MAT-STE-0001" })).toBeNull();
		expect(screen.getByRole("cell", { name: "MAT-STE-0002" })).toBeTruthy();
	});

	it("opens the stock entry", async () => {
		await renderPage();
		const cell = await screen.findByRole("cell", { name: "MAT-STE-0001" });
		await fireEvent.click(cell);
		await new Promise((resolve) => setTimeout(resolve));
		expect(cell.closest("tr")?.className).toContain("cursor-pointer");
		expect(pushed).toBe("/app/stock/entries/MAT-STE-0001");
	});

	it("keeps the list available to read-only roles but hides create", async () => {
		grants.value = [{ resource: "stock", actions: ["read"] }];
		await renderPage();

		expect(await screen.findByRole("cell", { name: "MAT-STE-0001" })).toBeTruthy();
		expect(screen.queryByRole("link", { name: "Move stock" })).toBeNull();
	});
});
