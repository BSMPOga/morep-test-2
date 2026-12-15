import { cleanup, render, screen, within } from "@testing-library/vue";
import { afterEach, describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { flags } from "../../shared/flags";
import { pinnedPersona } from "../../shell/me";
import HomePage from "./HomePage.vue";

const router = createRouter({
	history: createMemoryHistory(),
	routes: [{ path: "/:pathMatch(.*)*", component: { render: () => null } }],
});

describe("home waiting cards", () => {
	afterEach(cleanup);

	it("keeps the sample data visible when approval actions are unsupported", () => {
		const previousPersona = pinnedPersona.value;
		const previousInboxFlag = flags.inbox;
		const previousWidth = window.innerWidth;
		pinnedPersona.value = "raj";
		flags.inbox = false;
		Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440 });

		try {
			render(HomePage, { global: { plugins: [router] } });

			expect(
				screen.getByText("Sample items. Approval actions are unavailable until the workflow is supported."),
			).toBeTruthy();
			const section = screen.getByRole("region", { name: "Waiting on you" });
			expect(within(section).getByText("120 bags Portland cement for Vaughan site")).toBeTruthy();
			expect(within(section).getByText("Excavator rental, 3 weeks — Vaughan site")).toBeTruthy();
			for (const card of within(section).getAllByRole("article")) {
				for (const button of within(card).getAllByRole("button")) {
					expect(button.hasAttribute("disabled")).toBe(true);
				}
			}
		} finally {
			cleanup();
			pinnedPersona.value = previousPersona;
			flags.inbox = previousInboxFlag;
			Object.defineProperty(window, "innerWidth", { configurable: true, value: previousWidth });
		}
	});
});
