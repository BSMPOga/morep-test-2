import { apiRequest } from "../../api/client";
import { getDocument, pageDocuments, type DocumentRow } from "../../modules/documents/documents.api";

// Calls for the accounts screens that the shared document helpers do not cover.

export interface ReceivableRow {
	voucherType: string;
	voucherNo: string;
	voucherId: string;
	partyId: string;
	party: string;
	postingDate: string;
	dueDate: string | null;
	outstanding: string;
	age: number;
}

export const receivable = () =>
	apiRequest<{ asOf: string; rows: ReceivableRow[] }>("/accounts/receivable", { auth: true });

export interface BankMatch {
	paymentDocument: "Payment Entry" | "Journal Entry";
	paymentEntryId: string;
	name: string;
	postingDate: string;
	referenceNo: string | null;
	amount: string;
	// 1 = same amount, 2 = same reference, 3 = both (backend ranking).
	rank: number;
	distance: number;
}

export const bankMatches = (name: string) =>
	apiRequest<BankMatch[]>(`/accounts/bank-transactions/${encodeURIComponent(name)}/matches`, { auth: true });

export const reconcile = (name: string, vouchers: Pick<BankMatch, "paymentDocument" | "paymentEntryId">[]) =>
	apiRequest<DocumentRow>(`/documents/Bank%20Transaction/${encodeURIComponent(name)}/reconcile`, {
		auth: true,
		method: "POST",
		body: { vouchers },
	});

export const importStatement = (bankAccountId: string, csv: string) =>
	apiRequest<{ imported?: number; skipped?: number }>("/accounts/bank-statement-import", {
		auth: true,
		method: "POST",
		body: { bankAccountId, csv },
	});

// A bank transaction with the fields the matching list shows and its best suggestion.
export interface BankLine {
	name: string;
	date: string;
	description: string;
	amount: string; // signed: deposits positive
	bankAccountId: string;
	suggestion: BankMatch | null;
}

const num = (value: unknown) => Number(value ?? 0);

export async function unmatchedBankLines(): Promise<{ lines: BankLine[]; total: number }> {
	const page = await pageDocuments("Bank Transaction", { docstatus: 1, limit: 100 });
	const open = page.rows.filter((row) => row.status === "Unreconciled");
	const lines = await Promise.all(
		open.map(async (row): Promise<BankLine> => {
			const [doc, matches] = await Promise.all([
				getDocument("Bank Transaction", row.name),
				bankMatches(row.name).catch(() => [] as BankMatch[]),
			]);
			const p = doc.payload ?? {};
			const deposit = num(p.deposit);
			const best = matches[0];
			return {
				name: row.name,
				date: String(p.date ?? ""),
				description: String(p.description ?? ""),
				amount: String(deposit > 0 ? deposit : -num(p.withdrawal)),
				bankAccountId: String(p.bankAccountId ?? ""),
				suggestion: best && best.rank >= 1 ? best : null,
			};
		}),
	);
	return { lines, total: lines.length };
}
