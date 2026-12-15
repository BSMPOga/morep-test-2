import { cleanup, fireEvent, render, screen } from "@testing-library/vue";
import { afterEach, describe, expect, it } from "vitest";
import AppTransactionForm from "./AppTransactionForm.vue";

afterEach(cleanup);

describe("Journal Entry transaction form", () => {
	it("shows accounting rows and recalculates debit and credit totals as values change", async () => {
		render(AppTransactionForm, {
			props: { doctype: "Journal Entry", modelValue: {} },
		});

		expect(screen.getByRole("columnheader", { name: "No." })).toBeTruthy();
		expect(screen.getByText("No Data")).toBeTruthy();
		await fireEvent.click(screen.getByRole("button", { name: "Add Row" }));
		await fireEvent.click(screen.getByRole("button", { name: "Add Row" }));
		await fireEvent.update(screen.getByLabelText("Debit, line 1"), "25");
		await fireEvent.update(screen.getByLabelText("Credit, line 2"), "25");

		expect((screen.getByLabelText("Total Debit") as HTMLInputElement).value).toBe("25.0000");
		expect((screen.getByLabelText("Total Credit") as HTMLInputElement).value).toBe("25.0000");
	});

	it("uses date-time controls for job-card time logs", async () => {
		const view = render(AppTransactionForm, {
			props: {
				doctype: "Job Card",
				modelValue: {
					timeLogs: [
						{
							fromTime: "2026-12-15T03:02:00.000Z",
							toTime: "2026-12-15T04:02:00.000Z",
							completedQty: "1",
						},
					],
				},
			},
		});
		const fromTime = screen.getByLabelText("From Time, line 1") as HTMLInputElement;
		expect(fromTime.type).toBe("datetime-local");
		await fireEvent.update(fromTime, "2026-12-15T05:30");
		const [[updated]] = view.emitted("update:modelValue") as [[Record<string, unknown>]];
		expect((updated.timeLogs as Record<string, string>[])[0].fromTime).toMatch(/Z$/);
	});
});
