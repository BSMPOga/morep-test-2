import type { ChipTone } from "../../components/morep/MStatusChip.vue";

// How the API's computed asset, repair and maintenance statuses read on the Morep screens. Always shown as chips.
export interface StatusView {
	label: string;
	tone: ChipTone;
}

const ASSET_STATUS: Record<string, StatusView> = {
	Submitted: { label: "In use", tone: "success" },
	"Partially Depreciated": { label: "In use", tone: "success" },
	"Fully Depreciated": { label: "Fully depreciated", tone: "neutral" },
	"Out of Order": { label: "In repair", tone: "warning" },
	"In Maintenance": { label: "In maintenance", tone: "warning" },
	Draft: { label: "Not sent yet", tone: "neutral" },
	Sold: { label: "Sold", tone: "neutral" },
	Scrapped: { label: "Scrapped", tone: "neutral" },
	Capitalized: { label: "Capitalised", tone: "neutral" },
	Cancelled: { label: "Cancelled", tone: "danger" },
};

export const assetStatusView = (status: string): StatusView =>
	ASSET_STATUS[status] ?? { label: status, tone: "neutral" };

const LOG_STATUS: Record<string, StatusView> = {
	Overdue: { label: "Overdue", tone: "danger" },
	Planned: { label: "Planned", tone: "neutral" },
	Completed: { label: "Done", tone: "success" },
	Cancelled: { label: "Cancelled", tone: "neutral" },
};

export const logStatusView = (status: string): StatusView =>
	LOG_STATUS[status] ?? { label: status, tone: "neutral" };

// Assets that count as "in use" on the register.
export const IN_USE = new Set(["Submitted", "Partially Depreciated", "Fully Depreciated"]);
// Assets nobody can sell, scrap or move any more.
export const DISPOSED = new Set(["Sold", "Scrapped", "Capitalized", "Cancelled"]);

export const isoToday = () => new Date().toISOString().slice(0, 10);

export function monthName(iso: string): string {
	return new Date(`${iso}T00:00:00Z`).toLocaleString("en-GB", { month: "long", timeZone: "UTC" });
}

// Monday of the week of an ISO date, and the Sunday after it.
export function weekOf(iso: string): { start: string; end: string } {
	const d = new Date(`${iso}T00:00:00Z`);
	const back = (d.getUTCDay() + 6) % 7;
	const start = new Date(d.getTime() - back * 86_400_000);
	const end = new Date(start.getTime() + 6 * 86_400_000);
	return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

// "Open 35 min", "Open 2 h 5 min", "Open 3 days".
export function openFor(fromIso: string, now = Date.now()): string {
	const minutes = Math.max(0, Math.round((now - new Date(fromIso).getTime()) / 60_000));
	if (minutes < 60) return `Open ${minutes} min`;
	if (minutes < 24 * 60) {
		const rest = minutes % 60;
		return `Open ${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
	}
	const days = Math.floor(minutes / (24 * 60));
	return `Open ${days} day${days === 1 ? "" : "s"}`;
}

// Sum of decimal strings in cents, no float drift.
export function sumMoney(values: (string | null | undefined)[]): string {
	let cents = 0n;
	for (const v of values) {
		if (!v) continue;
		const [w = "0", f = ""] = v.replace(/^-/, "").split(".");
		const c = BigInt(w) * 100n + BigInt((f + "00").slice(0, 2));
		cents += v.startsWith("-") ? -c : c;
	}
	const neg = cents < 0n;
	const abs = neg ? -cents : cents;
	return `${neg ? "-" : ""}${abs / 100n}.${(abs % 100n).toString().padStart(2, "0")}`;
}
