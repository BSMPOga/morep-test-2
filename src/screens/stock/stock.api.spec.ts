import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../../api/client";
import { stockLedger } from "./stock.api";

vi.mock("../../api/client", () => ({
	apiRequest: vi.fn().mockResolvedValue([]),
}));

describe("stock ledger API", () => {
	beforeEach(() => vi.mocked(apiRequest).mockClear());

	it("loads all inventory transactions and preserves item-filtered trace requests", async () => {
		await stockLedger();
		expect(apiRequest).toHaveBeenCalledWith("/stock/ledger", { auth: true });

		vi.mocked(apiRequest).mockClear();
		await stockLedger("item-id");
		expect(apiRequest).toHaveBeenCalledWith("/stock/ledger?itemId=item-id", { auth: true });
	});
});
