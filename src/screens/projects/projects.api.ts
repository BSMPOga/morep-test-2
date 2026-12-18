import { apiRequest } from "../../api/client";
import {
	createDocument,
	getDocument,
	makeFrom,
	pageDocuments,
	saveDraft,
	submitDocument,
	type DocumentRow,
} from "../../modules/documents/documents.api";
import { getMaster, optionsByIds, pageMasters, type MasterRow } from "../../modules/masters/masters.api";

// What the projects screens read and write. Every call goes through the shared API helpers; the rules stay on the API.

export interface ProjectRow extends MasterRow {
	projectName: string;
	status: string;
	percentComplete: string | null;
	expectedEndDate: string | null;
	customerId: string | null;
	customer: string | null;
	estimatedCosting: string | null;
	totalCostingAmount: string;
	totalPurchaseCost: string;
	totalConsumedMaterialCost: string;
	totalBilledAmount: string;
	totalSalesAmount: string;
}

export interface TaskRow extends MasterRow {
	subject: string;
	status: string;
	expEndDate: string | null;
	overdue: boolean;
}

// Who a timesheet or claim belongs to, by name: its employee, else its user.
async function personNames(payloads: { employeeId?: string | null; userId?: string | null }[]) {
	const [employees, users] = await Promise.all([
		optionsByIds(
			"Employee",
			payloads.map((p) => p.employeeId ?? ""),
		).catch(() => []),
		optionsByIds(
			"User",
			payloads.map((p) => p.userId ?? ""),
		).catch(() => []),
	]);
	const byId = new Map([...employees, ...users].map((o) => [o.id, o.name]));
	return (p: { employeeId?: string | null; userId?: string | null }) =>
		byId.get(p.employeeId ?? p.userId ?? "") ?? "";
}

export const getProject = (id: string) => getMaster("Project", id) as Promise<ProjectRow>;

export async function projectTasks(projectId: string): Promise<TaskRow[]> {
	const page = await pageMasters("Task", { limit: 50, filters: { projectId } });
	return page.rows as TaskRow[];
}

export interface TimeLog {
	id: string;
	activityTypeId: string;
	fromTime: string;
	toTime: string;
	hours: string;
	projectId: string | null;
	taskId: string | null;
	isBillable: boolean;
	billingHours: string | null;
}

export interface TimesheetPayload {
	employeeId: string | null;
	userId: string | null;
	totalHours: string;
	timeLogs: TimeLog[];
}

export interface TimesheetDoc {
	row: DocumentRow;
	person: string;
	payload: TimesheetPayload;
}

// Draft timesheets with their time logs: the time waiting to be approved or submitted.
export async function draftTimesheets(limit = 50): Promise<TimesheetDoc[]> {
	const page = await pageDocuments("Timesheet", { docstatus: 0, limit } as never);
	const docs = await Promise.all(
		page.rows.map(async (row) => {
			const doc = await getDocument("Timesheet", row.name);
			return { row: doc, payload: doc.payload as unknown as TimesheetPayload };
		}),
	);
	const names = await personNames(docs.map((d) => d.payload));
	return docs.map((d) => ({ ...d, person: names(d.payload) }));
}

export const submitTimesheet = (name: string) => submitDocument("Timesheet", name);

export type BillableLog = {
	timesheetLogId: string;
	timesheetId: string;
	timesheet: string;
	projectId: string | null;
	project: string | null;
	billingHours: string;
	billingAmount: string;
};

export const billableTimesheets = (projectId: string, customerId?: string | null) => {
	const query = new URLSearchParams({ projectId });
	if (customerId) query.set("customerId", customerId);
	return apiRequest<BillableLog[]>(`/projects/billable-timesheets?${query}`, { auth: true });
};

// An invoice per timesheet with hours left to bill; the API refuses what is not billable and says why.
export async function invoiceTimesheets(timesheets: string[], itemId: string, customerId: string | null) {
	const made: DocumentRow[] = [];
	for (const name of timesheets) {
		made.push(await makeFrom("Sales Invoice", "Timesheet", name, { itemId, customerId }));
	}
	return made;
}

export interface ExpenseClaimDoc {
	row: DocumentRow;
	person: string;
	payload: {
		employeeId: string;
		postingDate: string;
		approvalStatus: string;
		totalClaimedAmount: string;
		expenses: { description: string | null; amount: string; expenseDate: string }[];
	} & Record<string, unknown>;
}

// Claims waiting for approval: drafts still marked Draft.
export async function claimsToApprove(): Promise<ExpenseClaimDoc[]> {
	const page = await pageDocuments("Expense Claim", { docstatus: 0, limit: 50 } as never);
	const docs = await Promise.all(
		page.rows.map(async (row) => {
			const doc = await getDocument("Expense Claim", row.name);
			return { row: doc, payload: (doc.payload ?? {}) as unknown as ExpenseClaimDoc["payload"] };
		}),
	);
	const names = await personNames(docs.map((d) => d.payload));
	return docs
		.filter((doc) => (doc.payload.approvalStatus ?? "Draft") === "Draft")
		.map((d) => ({ ...d, person: names(d.payload) }));
}

// Approving is the claim marked Approved, then submitted (the API posts it to the project's expense accounts).
export async function approveClaim(doc: ExpenseClaimDoc) {
	const {
		totalClaimedAmount,
		totalSanctionedAmount,
		totalAmountReimbursed,
		paymentVoucherNo,
		status,
		...body
	} = doc.payload as Record<string, unknown>;
	void [totalClaimedAmount, totalSanctionedAmount, totalAmountReimbursed, paymentVoucherNo, status];
	await saveDraft("Expense Claim", doc.row.name, { ...body, approvalStatus: "Approved" });
	return submitDocument("Expense Claim", doc.row.name);
}

// The employee a user is (the Employee master links a user), and the claim types a new expense can use.
export async function myEmployee(userId: string): Promise<MasterRow | null> {
	const page = await pageMasters("Employee", { limit: 1, filters: { userId } });
	return page.rows[0] ?? null;
}

export async function firstExpenseType(): Promise<string | null> {
	const page = await pageMasters("Expense Claim Type", { limit: 1 });
	return page.rows[0]?.id ?? null;
}

export interface NewExpense {
	employeeId: string;
	expenseTypeId: string;
	merchant: string;
	total: string;
	hst: string;
	projectId: string | null;
	date: string;
	// Custom field values (Customize Form).
	custom?: Record<string, unknown>;
}

export async function sendExpense(input: NewExpense) {
	const draft = await createDocument("Expense Claim");
	const body = {
		employeeId: input.employeeId,
		postingDate: input.date,
		approvalStatus: "Draft",
		projectId: input.projectId || null,
		remark: input.hst ? `HST ${input.hst} included` : null,
		custom: input.custom ?? {},
		expenses: [
			{
				expenseDate: input.date,
				expenseTypeId: input.expenseTypeId,
				description: input.merchant,
				amount: input.total,
				projectId: input.projectId || null,
			},
		],
	};
	return saveDraft("Expense Claim", draft.name, body);
}

export async function newDayTimesheet(
	userId: string,
	log: Omit<TimeLog, "id" | "billingHours" | "hours">,
	custom: Record<string, unknown> = {},
) {
	const draft = await createDocument("Timesheet");
	return saveDraft("Timesheet", draft.name, { userId, timeLogs: [log], custom });
}

export const addLog = (
	doc: TimesheetDoc,
	log: Omit<TimeLog, "id" | "billingHours" | "hours">,
	custom: Record<string, unknown> = {},
) =>
	saveDraft("Timesheet", doc.row.name, {
		custom,
		employeeId: doc.payload.employeeId,
		userId: doc.payload.userId,
		timeLogs: [
			...doc.payload.timeLogs.map(({ id, hours, billingHours, ...rest }) => {
				void [id, hours, billingHours];
				return rest;
			}),
			log,
		],
	});
