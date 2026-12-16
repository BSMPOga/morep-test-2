import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/vue";
import { createMemoryHistory, createRouter } from "vue-router";
import { grants } from "../../modules/access/access";
import type { LedgerRow } from "./stock.api";
import MoveStockList from "./MoveStockList.vue";
import { stockLedger } from "./stock.api";

vi.mock("./stock.api", () => ({ stockLedger: vi.fn() }));

const transaction: LedgerRow = {
	id: "ledger-row-1",
	postingDate: "2026-03-01",
	voucherType: "Stock Entry",
	voucherNo: "MAT-STE-0001",
	item: "CEMENT-40",
	warehouse: "Stores",
	batch: null,
	serialNos: null,
	actualQty: "-3",
	balanceQty: "7",
};

async function renderPage() {
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [
			{ path: "/app/stock/move", component: MoveStockList },
			{ path: "/app/stock/move/new", component: { template: "<div />" } },
		],
	});
	await router.push("/app/stock/move");
	await router.isReady();
	return render(MoveStockList, { global: { plugins: [router] } });
}

describe("MoveStockList", () => {
	beforeEach(() => {
		grants.value = [{ resource: "stock", actions: ["read", "create"] }];
		vi.mocked(stockLedger).mockResolvedValue([transaction]);
	});

	afterEach(() => {
		grants.value = [];
		vi.clearAllMocks();
	});

	it("shows ledger transactions and opens the existing move form", async () => {
		await renderPage();

		expect(await screen.findByRole("cell", { name: "Stock Entry · MAT-STE-0001" })).toBeTruthy();
		expect(screen.getByRole("cell", { name: "CEMENT-40" })).toBeTruthy();
		expect(screen.getByRole("cell", { name: "Stores" })).toBeTruthy();
		expect(screen.getByRole("link", { name: "Move stock" }).getAttribute("href")).toBe("/app/stock/move/new");
		expect(stockLedger).toHaveBeenCalledOnce();
	});

	it("keeps the transaction list available to read-only roles but hides create", async () => {
		grants.value = [{ resource: "stock", actions: ["read"] }];
		await renderPage();

		expect(await screen.findByRole("cell", { name: "Stock Entry · MAT-STE-0001" })).toBeTruthy();
		expect(screen.queryByRole("link", { name: "Move stock" })).toBeNull();
	});
});
