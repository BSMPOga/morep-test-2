import { cleanup, render, screen, within } from "@testing-library/vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { grants } from "../../modules/access/access";
import { pinnedPersona } from "../../shell/me";
import {
	getDocument,
	getWorkflow,
	pageDocuments,
	pendingWorkflow,
} from "../../modules/documents/documents.api";
import HomePage from "./HomePage.vue";

vi.mock("../../modules/documents/documents.api", async (original) => ({
	...(await original<object>()),
	pageDocuments: vi.fn(),
	pendingWorkflow: vi.fn(),
	getWorkflow: vi.fn(),
	getDocument: vi.fn(),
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

	it("shows workflow approvals with their own working buttons, overdue flagged", async () => {
		vi.mocked(pendingWorkflow).mockResolvedValue([
			{
				doctype: "Purchase Order",
				name: "PO-0001",
				state: "Pending Approval",
				style: null,
				since: "2026-01-01T00:00:00Z",
			},
		]);
		vi.mocked(getDocument).mockResolvedValue(pending);
		vi.mocked(getWorkflow).mockResolvedValue({
			state: null,
			actions: [
				{ action: "Approve", nextState: "Approved" },
				{ action: "Reject", nextState: "Rejected" },
			],
		});
		vi.mocked(pageDocuments).mockResolvedValue({ rows: [], total: 0 });
		render(HomePage, { global: { plugins: [router] } });
		const section = await screen.findByRole("region", { name: "Waiting on you" });
		expect(await within(section).findByText("Purchase Order for Acme is waiting on you")).toBeTruthy();
		expect(within(section).getByText("Overdue")).toBeTruthy();
		expect(within(section).getByRole("button", { name: "Approve" }).hasAttribute("disabled")).toBe(false);
		expect(within(section).getByRole("button", { name: "Reject" })).toBeTruthy();
	});

	it("says nothing is waiting, with no sample cards, when nothing is", async () => {
		vi.mocked(pendingWorkflow).mockResolvedValue([]);
		vi.mocked(pageDocuments).mockResolvedValue({ rows: [], total: 0 });
		render(HomePage, { global: { plugins: [router] } });
		const section = await screen.findByRole("region", { name: "Waiting on you" });
		expect(await within(section).findByText("Nothing waiting on you")).toBeTruthy();
		expect(within(section).queryAllByRole("article")).toHaveLength(0);
	});
});
