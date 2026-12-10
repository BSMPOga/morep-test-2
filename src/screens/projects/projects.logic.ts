import Decimal from "decimal.js";
import type { ChipTone } from "../../components/morep/MStatusChip.vue";
import type { ProjectRow, TaskRow, TimeLog, TimesheetDoc } from "./projects.api";

export function taskChip(task: Pick<TaskRow, "status" | "overdue">): { tone: ChipTone; label: string } {
	if (task.overdue) return { tone: "warning", label: "Overdue" };
	switch (task.status) {
		case "Working":
			return { tone: "info", label: "Working" };
		case "Pending Review":
			return { tone: "waiting", label: "Pending review" };
		case "Completed":
			return { tone: "success", label: "Completed" };
		case "Cancelled":
			return { tone: "neutral", label: "Cancelled" };
		default:
			return { tone: "neutral", label: "Not started" };
	}
}

const num = (value: string | null | undefined) => new Decimal(value || 0);

// Cost to date: what the project's time, purchases and consumed material add up to (the API works these out).
export function projectMoney(project: ProjectRow) {
	const cost = num(project.totalCostingAmount)
		.plus(num(project.totalPurchaseCost))
		.plus(num(project.totalConsumedMaterialCost));
	const budget = num(project.estimatedCosting);
	const done = num(project.percentComplete);
	return {
		cost: cost.toFixed(2),
		billed: num(project.totalBilledAmount).toFixed(2),
		budgetPercent: budget.gt(0) ? cost.div(budget).times(100).round().toNumber() : null,
		donePercent: done.round().toNumber(),
	};
}

// A project is at risk when a task is overdue, or the cost has used more of the budget than the work is done.
export function atRisk(project: ProjectRow, tasks: Pick<TaskRow, "overdue">[]): boolean {
	if (project.status !== "Open") return false;
	const { budgetPercent, donePercent } = projectMoney(project);
	return tasks.some((task) => task.overdue) || (budgetPercent !== null && budgetPercent > donePercent + 25);
}

const ms = (iso: string) => new Date(iso).getTime();

export type LogLine = {
	id: string;
	log: TimeLog;
	timesheet: string;
	person: string;
	overlapHours: number;
	overlapDay: string | null;
};

// Each person's logs with the hours that overlap another of their logs (the API refuses those on submit).
export function logLines(docs: TimesheetDoc[]): LogLine[] {
	const lines: LogLine[] = docs.flatMap((doc) =>
		doc.payload.timeLogs.map((log) => ({
			id: log.id,
			log,
			timesheet: doc.row.name,
			person: doc.person,
			overlapHours: 0,
			overlapDay: null as string | null,
		})),
	);
	for (const line of lines) {
		for (const other of lines) {
			if (other === line || other.person !== line.person) continue;
			const start = Math.max(ms(line.log.fromTime), ms(other.log.fromTime));
			const end = Math.min(ms(line.log.toTime), ms(other.log.toTime));
			if (end > start) {
				line.overlapHours += (end - start) / 3_600_000;
				line.overlapDay = new Date(start).toISOString().slice(0, 10);
			}
		}
	}
	return lines;
}

// A local clock time as an ISO date-time without a zone.
export function localIso(date: Date): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Where the next log of the day starts: after the last one of that day, else 08:00.
export function nextStart(day: Date, logs: Pick<TimeLog, "toTime">[]): Date {
	let start = new Date(day);
	start.setHours(8, 0, 0, 0);
	for (const log of logs) {
		const end = new Date(log.toTime);
		if (end > start && end.toDateString() === day.toDateString()) start = end;
	}
	return start;
}
