import { reactive } from "vue";

// Feature flags for parts of a screen the design shows but the build holds back: orange screens' held-back
// capabilities (CAP-xx) and API gaps mocked in the UI (docs/frontend/api-gaps.md). All are off by default; a demo
// turns one on with ?flags=name,name (kept in localStorage "morep.flags").
export const FLAG_NAMES = [
	// Home tiles whose figures the API cannot give yet; shown with the design's sample figures.
	"homeSampleTiles",
	// The approvals inbox (INBOX.*): no approvals/workflow API yet.
	"inbox",
	// Go to → Ask a question (governed natural-language search, REP.1.3).
	"askQuestion",
	// Several companies in the company switcher (CAP-27): the API has one company per user.
	"companySwitch",
	// Offline queue on phone screens (CAP-26).
	"offlineQueue",
	// Company setup progress "Step n of 6" and the tax template defaults (CAP-33): no setup-progress API.
	"setupWizard",
	// Separation-of-duties conflict banner and exception request on People and roles (CAP-04, CAP-07).
	"separationOfDuties",
	// Owner column on Module settings (CAP-13, CAP-30, CAP-50): the API has no settings owners.
	"settingsOwners",
	// Import, Export and New record on Setup records (CAP-13, CAP-29, CAP-30).
	"setupRecordTools",
	// buying: side-by-side quote comparison (CAP-32), supplier score and bank check (CAP-18), request approval and
	// budget check (CAP-05/10), sending the order to the supplier by e-mail and portal (CAP-01/63).
	"quoteCompare",
	"supplierScore",
	"requestApproval",
	"sendToSupplier",
	// Assets: finance books on "Register an asset" (several depreciation books per asset, CAP-59).
	"assetFinanceBooks",
	// Assets: labour hours on a repair (the API has no labour field yet).
	"repairLabour",
	// Stock: rejected quantity and rejected warehouse on a receipt (CAP-04); the API has no field for them.
	"receiveRejected",
	// Stock: damage photo on a receipt (CAP-28); no attachment on a purchase receipt row yet.
	"damagePhoto",
	// Stock: blind count and sending a count difference for approval (CAP-04, CAP-05); no approval API for counts.
	"countReview",
	// Add photo on Report a stop (CAP-01): the API has no attachment on a downtime entry (manufacturing).
	"stopPhoto",
	// Projects (CAP-10): the project cost and billed cards of the cockpit (budget vs actual by project dimension).
	"projectMoneyCard",
	// Projects (CAP-05): the weekly time-approval workflow (waiting chip, return to the person).
	"timeApproval",
	// Projects (CAP-62): expense policy checks (receipt rules, late claims) on the claim list.
	"expensePolicyChecks",
	// Projects (CAP-21, CAP-01): the receipt read by AI (confidence per field) on the phone expense screen.
	"receiptReading",
	// Reports: save, export and schedule a report; drill-down from a figure (REP.1.2, CAP-60/CAP-02).
	"reportShare",
	// accounts: AI invoice reading and the e-mail inbox for supplier invoices (CAP-21).
	"aiInvoiceReading",
	// accounts: three-way match against the order and receipt, price tolerance and approval (CAP-19).
	"threeWayMatch",
	// accounts: dunning reminders and fees (CAP-17); the API has no Dunning document.
	"dunning",
	// accounts: bank matching rules and "why" explanations (CAP-22).
	"bankRules",
	// accounts: send a journal for approval and reverse on a date (CAP-57).
	"journalApproval",
	// Dispatch screen: carrier, driver and departure time (O2C.2.2). The delivery note has no such fields yet.
	"dispatchCarrier",
] as const;
export type FlagName = (typeof FLAG_NAMES)[number];
const KEY = "morep.flags";

function initial(): Record<FlagName, boolean> {
	const on = new Set<string>();
	try {
		for (const name of JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]) on.add(name);
		const fromUrl = new URLSearchParams(window.location.search).get("flags");
		if (fromUrl !== null) {
			on.clear();
			for (const name of fromUrl.split(",").filter(Boolean)) on.add(name);
			localStorage.setItem(KEY, JSON.stringify([...on]));
		}
	} catch {
		// no storage or no window (tests): all off
	}
	return Object.fromEntries(FLAG_NAMES.map((name) => [name, on.has(name)])) as Record<FlagName, boolean>;
}

export const flags = reactive(initial());
export const isOn = (name: FlagName) => flags[name];
