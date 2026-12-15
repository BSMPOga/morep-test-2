import { describe, expect, it } from "vitest";
import type { DocumentRow } from "../../modules/documents/documents.api";
import type { ProjectRow, TimesheetDoc } from "./projects.api";
import { atRisk, localIso, logLines, nextStart, projectMoney, taskChip } from "./projects.logic";

const project = (over: Partial<ProjectRow> = {}) =>
	({
		id: "p1",
		name: "Vaughan",
		status: "Open",
		percentComplete: "42",
		estimatedCosting: "1000",
		totalCostingAmount: "300",
		totalPurchaseCost: "200",
		totalConsumedMaterialCost: "100",
		totalBilledAmount: "740",
		...over,
	}) as ProjectRow;

const sheet = (person: string, from: string, to: string, id: string): TimesheetDoc => ({
	row: { name: `TS-${id}` } as DocumentRow,
	person,
	payload: {
		employeeId: null,
		userId: null,
		totalHours: "0",
		timeLogs: [
			{
				id,
				activityTypeId: "a",
				fromTime: from,
				toTime: to,
				hours: "1",
				projectId: null,
				taskId: null,
				isBillable: true,
				billingHours: null,
			},
		],
	},
});

describe("projects logic", () => {
	it("adds the project's costs and compares them with the budget", () => {
		expect(projectMoney(project())).toEqual({
			cost: "600.00",
			billed: "740.00",
			budgetPercent: 60,
			donePercent: 42,
		});
		expect(projectMoney(project({ estimatedCosting: null })).budgetPercent).toBeNull();
	});

	it("flags a project at risk when a task is overdue or the budget runs ahead of the work", () => {
		expect(atRisk(project(), [{ overdue: false }])).toBe(false);
		expect(atRisk(project(), [{ overdue: true }])).toBe(true);
		expect(atRisk(project({ totalCostingAmount: "700" }), [])).toBe(true);
		expect(atRisk(project({ status: "Completed" }), [{ overdue: true }])).toBe(false);
	});

	it("maps a task to a status chip", () => {
		expect(taskChip({ status: "Working", overdue: false })).toEqual({ tone: "info", label: "Working" });
		expect(taskChip({ status: "Open", overdue: true }).label).toBe("Overdue");
		expect(taskChip({ status: "Open", overdue: false }).label).toBe("Not started");
	});

	it("finds the hours one person's logs overlap", () => {
		const lines = logLines([
			sheet("Ken", "2026-12-10T09:00:00Z", "2026-12-10T12:00:00Z", "a"),
			sheet("Ken", "2026-12-10T10:00:00Z", "2026-12-10T13:00:00Z", "b"),
			sheet("Aisha", "2026-12-10T10:00:00Z", "2026-12-10T13:00:00Z", "c"),
		]);
		expect(lines.map((l) => l.overlapHours)).toEqual([2, 2, 0]);
		expect(lines[0]!.overlapDay).toBe("2026-12-10");
	});

	it("starts the next log after the last one of the day, else at 08:00", () => {
		const day = new Date(2026, 11, 10);
		expect(localIso(nextStart(day, []))).toBe("2026-12-10T08:00");
		expect(localIso(nextStart(day, [{ toTime: "2026-12-10T11:30" }]))).toBe("2026-12-10T11:30");
	});
});
