import { apiRequest } from "../../api/client";
import {
	ACCOUNTS_REPORTS,
	accountsQuery,
	reportTable,
	type AccountsReport,
	type ReportTable,
} from "../../modules/accounts/reports";
import { STOCK_REPORTS, reportQuery, shown, type StockReport } from "../../modules/stock/reports";
import { formatMoney, formatNumber } from "../../shared/format";
import { MANUFACTURING_REPORTS } from "../../modules/manufacturing/reports";
import { PROJECTS_REPORTS, projectsQuery, type ProjectsReport } from "../../modules/projects/reports";

// Projects and manufacturing reports share one shape and one runner.
const OPERATIONS_REPORTS = [...PROJECTS_REPORTS, ...MANUFACTURING_REPORTS];
const PROJECTS_TEXT: Record<string, [string, string]> = {
	"project-summary": ["How are our projects doing?", "Each project with its tasks, progress and dates."],
	"daily-timesheet-summary": [
		"Who logged time, and on what?",
		"Timesheet hours by day, person and activity.",
	],
	"timesheet-billing-summary": ["What time can we bill?", "Billable and billed hours by person and project."],
	"delayed-tasks-summary": ["Which tasks are late?", "Open tasks past their expected end date."],
};

const MANUFACTURING_TEXT: Record<string, [string, string]> = {
	"work-order-summary": ["Where is each work order?", "Work orders with their item, status and quantities."],
	"bom-stock-report": [
		"Can we build this BOM from stock?",
		"The BOM's materials against what the warehouse holds.",
	],
	"bom-explorer": ["What goes into this BOM?", "Every item in the BOM, through its sub-assemblies."],
	"job-card-summary": [
		"How are the job cards going?",
		"Job cards in the period with their operation and status.",
	],
	"downtime-analysis": ["Where did we lose time?", "Downtime in the period by workstation and reason."],
	"production-analytics": ["How much did we make?", "Production in the period, by item."],
};

// One catalogue of the reports the API gives (accounts and stock), with the question each answers.
export interface CatalogEntry {
	slug: string;
	title: string;
	module: "Accounts" | "Stock" | "Manufacturing" | "Projects";
	question: string;
	definition: string;
	kind: "accounts" | "stock" | "operations";
	key: string;
}

const ACCOUNTS_TEXT: Record<string, [string, string]> = {
	"general-ledger": [
		"What was posted to an account, and by which voucher?",
		"Every ledger entry in the period, with opening, total and closing balance.",
	],
	"trial-balance": [
		"Do the books balance?",
		"Opening, movement and closing balance of every account, debit and credit side by side.",
	],
	"profit-and-loss": [
		"Did we make a profit this period?",
		"Income less expense for the period, by account and period.",
	],
	"balance-sheet": [
		"What do we own and what do we owe?",
		"Assets, liabilities and equity as of the end of the period.",
	],
	receivable: [
		"Who owes us money, and for how long?",
		"Outstanding customer invoices grouped by how overdue they are.",
	],
	payable: [
		"What do we owe our suppliers, and when is it due?",
		"Outstanding supplier invoices grouped by how overdue they are.",
	],
	"bank-reconciliation-statement": [
		"Does the bank agree with our books?",
		"The ledger balance of a bank account, less what has not yet cleared the bank.",
	],
};
const STOCK_TEXT: Record<string, [string, string]> = {
	balance: [
		"How much stock do we have, and what is it worth?",
		"Opening, movement and balance by item and warehouse.",
	],
	ledger: [
		"What moved in and out of stock?",
		"Every stock movement in the period with the voucher behind it.",
	],
	ageing: [
		"Which stock has been sitting the longest?",
		"Quantity and value by item, grouped by how long it has been held.",
	],
	projected: [
		"Will we have enough stock to meet orders?",
		"Actual, ordered and reserved quantity, and what that projects to.",
	],
};

export const CATALOG: CatalogEntry[] = [
	...ACCOUNTS_REPORTS.map((report): CatalogEntry => {
		const [question, definition] = ACCOUNTS_TEXT[report.key] ?? ["", ""];
		return {
			slug: report.slug,
			title: report.title,
			module: "Accounts",
			question,
			definition,
			kind: "accounts",
			key: report.key,
		};
	}),
	...PROJECTS_REPORTS.map((report): CatalogEntry => {
		const [question, definition] = PROJECTS_TEXT[report.key] ?? ["", ""];
		return {
			slug: report.slug,
			title: report.title,
			module: "Projects",
			question,
			definition,
			kind: "operations",
			key: report.key,
		};
	}),
	...MANUFACTURING_REPORTS.map((report): CatalogEntry => {
		const [question, definition] = MANUFACTURING_TEXT[report.key] ?? ["", ""];
		return {
			slug: report.slug,
			title: report.title,
			module: "Manufacturing",
			question,
			definition,
			kind: "operations",
			key: report.key,
		};
	}),
	...STOCK_REPORTS.map((report): CatalogEntry => {
		const [question, definition] = STOCK_TEXT[report.key] ?? ["", ""];
		return {
			slug: report.slug,
			title: report.title,
			module: "Stock",
			question,
			definition,
			kind: "stock",
			key: report.key,
		};
	}),
];

// The catalogue grouped by the question each report answers (REP.1.1).
const GROUPS: [string, string[]][] = [
	["How are we doing financially?", ["profit-and-loss", "balance-sheet", "trial-balance", "general-ledger"]],
	["Who owes whom, and when?", ["receivable", "payable", "bank-reconciliation-statement"]],
	["What stock do we have and what is it worth?", ["balance", "ledger", "ageing", "projected"]],
	[
		"How are our projects and people's time going?",
		["project-summary", "delayed-tasks-summary", "daily-timesheet-summary", "timesheet-billing-summary"],
	],
	[
		"How is production going?",
		[
			"work-order-summary",
			"job-card-summary",
			"production-analytics",
			"downtime-analysis",
			"bom-stock-report",
			"bom-explorer",
		],
	],
];
export const QUESTIONS = GROUPS.map(([question, keys]) => ({
	question,
	reports: keys.map((key) => CATALOG.find((entry) => entry.key === key)!),
}));

export const catalogEntry = (slug: string) => CATALOG.find((entry) => entry.slug === slug);

// Match a typed question against titles, questions and definitions: every word must appear somewhere.
export function searchCatalog(text: string, entries: CatalogEntry[] = CATALOG): CatalogEntry[] {
	const words = text.toLowerCase().split(/\s+/).filter(Boolean);
	if (!words.length) return entries;
	return entries.filter((entry) => {
		const haystack = `${entry.title} ${entry.question} ${entry.definition} ${entry.module}`.toLowerCase();
		return words.every((word) => haystack.includes(word));
	});
}

export const accountsDefinition = (entry: CatalogEntry): AccountsReport =>
	ACCOUNTS_REPORTS.find((report) => report.key === entry.key)!;
export const stockDefinition = (entry: CatalogEntry): StockReport =>
	STOCK_REPORTS.find((report) => report.key === entry.key)!;

export interface Metric {
	label: string;
	value: string;
	definition: string;
}
export interface ReportResult {
	table: ReportTable;
	metrics: Metric[];
}

const money = (value: unknown) => (value === undefined || value === null ? "" : formatMoney(String(value)));
const total = (value: unknown) => (value as Record<string, unknown> | undefined)?.total ?? value;

function accountsMetrics(key: string, data: Record<string, unknown>, rows: number): Metric[] {
	const rowsTile = {
		label: "Rows shown",
		value: formatNumber(rows, 0),
		definition: "Lines in the table below.",
	};
	const totals = data.totals as Record<string, unknown> | undefined;
	if (key === "profit-and-loss")
		return [
			{
				label: "Total income",
				value: money(total(data.totalIncome)),
				definition: "Credit-side income accounts.",
			},
			{
				label: "Total expense",
				value: money(total(data.totalExpense)),
				definition: "Debit-side expense accounts.",
			},
			{
				label: "Profit for the period",
				value: money(total(data.netProfit)),
				definition: "Income less expense.",
			},
		];
	if (key === "balance-sheet")
		return [
			{
				label: "Total assets",
				value: money(total(data.totalAssets)),
				definition: "Debit balance of asset accounts.",
			},
			{
				label: "Total liabilities",
				value: money(total(data.totalLiabilities)),
				definition: "Credit balance of liability accounts.",
			},
			{
				label: "Total equity",
				value: money(total(data.totalEquity)),
				definition: "Credit balance of equity accounts.",
			},
		];
	if (key === "receivable" || key === "payable")
		return [
			{ label: "Invoiced", value: money(totals?.invoiced), definition: "Total of the invoices listed." },
			{
				label: "Outstanding",
				value: money(totals?.outstanding),
				definition: "Invoiced less paid and credited.",
			},
			rowsTile,
		];
	if (key === "trial-balance" || key === "general-ledger")
		return [
			{ label: "Total debit", value: money(totals?.debit), definition: "Debits in the period." },
			{ label: "Total credit", value: money(totals?.credit), definition: "Credits in the period." },
			rowsTile,
		];
	return [rowsTile];
}

export async function runAccounts(
	entry: CatalogEntry,
	filters: Record<string, unknown>,
): Promise<ReportResult> {
	const data = await apiRequest<Record<string, unknown>>(`/accounts/${entry.key}${accountsQuery(filters)}`, {
		auth: true,
	});
	const table = reportTable(entry.key as never, data, Boolean(filters.groupBy));
	return { table, metrics: accountsMetrics(entry.key, data, table.rows.length) };
}

export async function runStock(entry: CatalogEntry, filters: Record<string, string>): Promise<ReportResult> {
	const rows = await apiRequest<Record<string, unknown>[]>(`/stock/${entry.key}${reportQuery(filters)}`, {
		auth: true,
	});
	const definition = stockDefinition(entry);
	const table: ReportTable = {
		columns: definition.columns,
		rows: rows.map((cells) => ({
			cells: Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, shown(v)])),
		})),
	};
	const metrics: Metric[] = [
		{ label: "Rows shown", value: formatNumber(rows.length, 0), definition: "Lines in the table below." },
	];
	if (entry.key === "balance") {
		const value = rows.reduce((sum, row) => sum + Number(row.balanceValue ?? 0), 0);
		metrics.push({
			label: "Stock value",
			value: formatMoney(value),
			definition: "Balance value of every row.",
		});
	}
	return { table, metrics };
}

export const operationsDefinition = (entry: CatalogEntry): ProjectsReport =>
	OPERATIONS_REPORTS.find((report) => report.key === entry.key)!;

// A projects or manufacturing report; one that needs a filter (a BOM) shows nothing until it is chosen.
export async function runOperations(
	entry: CatalogEntry,
	filters: Record<string, unknown>,
): Promise<ReportResult> {
	const definition = operationsDefinition(entry);
	const waiting = definition.filters.some((field) => field.required && !filters[field.key]);
	const result = waiting
		? []
		: await apiRequest<Record<string, unknown>[] | { items: Record<string, unknown>[] }>(
				`${definition.endpoint ?? "/projects/reports"}/${definition.key}${projectsQuery(filters)}`,
				{ auth: true },
			);
	const rows = Array.isArray(result) ? result : result.items;
	return {
		table: {
			columns: definition.columns,
			rows: rows.map((cells) => ({
				cells: Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, shown(v)])),
			})),
		},
		metrics: [
			{ label: "Rows shown", value: formatNumber(rows.length, 0), definition: "Lines in the table below." },
		],
	};
}
