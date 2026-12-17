import { cleanup, render, screen, within } from "@testing-library/vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { grants } from "../../modules/access/access";
import { pinnedPersona } from "../../shell/me";
import { pageDocuments } from "../../modules/documents/documents.api";
import HomePage from "./HomePage.vue";

vi.mock("../../modules/documents/documents.api", async (original) => ({
	...(await original<object>()),
	pageDocuments: vi.fn(),
}));

const router = createRouter({
	history: createMemoryHistory(),
	routes: [{ path: "/:pathMatch(.*)*", component: { render: () => null } }],
});
const pending = {
	id: "1",
	doctype: "Purchase Order",
	name: "PO-0001",
	docstatus: 0,
	amendedFrom: null,
	payload: {},
	createdAt: "2026-01-01T00:00:00Z",
	status: "Pending Approval",
	supplier: "Acme",
	grandTotal: "100.00",
};

describe("home waiting on you", () => {
	const previous = { persona: pinnedPersona.value, width: window.innerWidth };
	beforeEach(() => {
		pinnedPersona.value = "raj";
		grants.value = [{ resource: "buying", actions: ["read", "approve"] }];
		Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });
	});
	afterEach(() => {
		cleanup();
		grants.value = [];
		pinnedPersona.value = previous.persona;
		Object.defineProperty(window, "innerWidth", { configurable: true, value: previous.width });
		vi.clearAllMocks();
	});

	it("shows real approvals with working buttons, overdue flagged", async () => {
		vi.mocked(pageDocuments).mockImplementation(async (doctype) =>
			doctype === "Purchase Order" ? { rows: [pending], total: 1 } : { rows: [], total: 0 },
		);
		render(HomePage, { global: { plugins: [router] } });
		const section = await screen.findByRole("region", { name: "Waiting on you" });
		expect(await within(section).findByText("Approve purchase order for Acme")).toBeTruthy();
		expect(within(section).getByText("Overdue")).toBeTruthy();
		expect(within(section).getByRole("button", { name: "Approve" }).hasAttribute("disabled")).toBe(false);
	});

	it("falls back to the sample cards, actions disabled, when nothing is waiting", async () => {
		vi.mocked(pageDocuments).mockResolvedValue({ rows: [], total: 0 });
		render(HomePage, { global: { plugins: [router] } });
		const section = await screen.findByRole("region", { name: "Waiting on you" });
		expect(within(section).getByText("120 bags Portland cement for Vaughan site")).toBeTruthy();
		for (const card of within(section).getAllByRole("article"))
			for (const button of within(card).getAllByRole("button"))
				expect(button.hasAttribute("disabled")).toBe(true);
	});
});
