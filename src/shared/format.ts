import { ref } from "vue";
// Display formats from the decision log: dates always show day, month and year (D-25), times are 24 h (D-12),
// money shows the organization's currency with its one symbol ($, ₦), codes use tabular figures.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type DateInput = string | Date | null | undefined;

function toDate(value: DateInput): Date | null {
	if (value === null || value === undefined || value === "") return null;
	if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
	// A plain ISO date is a calendar day, not an instant: read it in local time so it never shifts a day.
	const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
	const date = day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(value);
	return Number.isNaN(date.getTime()) ? null : date;
}

/** "8 Dec 2026". Empty for a missing or invalid date. */
export function formatDate(value: DateInput): string {
	const date = toDate(value);
	return date ? `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}` : "";
}

/** "09:05" (24 h). */
export function formatTime(value: DateInput): string {
	const date = toDate(value);
	if (!date) return "";
	return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/** "8 Dec 2026, 09:05". */
export function formatDateTime(value: DateInput): string {
	const date = toDate(value);
	return date ? `${formatDate(date)}, ${formatTime(date)}` : "";
}

/** Reads "11 Dec 2026", "11 December 2026" or "2026-12-11" as an ISO day ("2026-12-11"); null if not a date. */
export function parseDate(text: string): string | null {
	const value = text.trim();
	const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
	if (iso) return toDate(value) ? value : null;
	const words = /^(\d{1,2})\s+([A-Za-z]{3,})\.?\s+(\d{4})$/.exec(value);
	if (!words) return null;
	const month = MONTHS.findIndex((m) => words[2].toLowerCase().startsWith(m.toLowerCase()));
	const day = Number(words[1]);
	if (month < 0 || day < 1 || day > new Date(Number(words[3]), month + 1, 0).getDate()) return null;
	return `${words[3]}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// Every amount shows in the organization's currency, set when the company loads (shell/me.ts). The currency an
// amount comes with is only used until then.
// A ref, so a screen drawn before the company loaded redraws in its currency.
const organizationCurrency = ref<string | null>(null);
export function setOrganizationCurrency(currency: string | null | undefined) {
	organizationCurrency.value = currency || null;
}
const currencyOf = (currency?: string | null) => organizationCurrency.value ?? (currency || "CAD");

/** Design sample data is written in CA$; show it in the organization's currency (strings, deep). */
export function inCurrency<T>(value: T): T {
	if (typeof value === "string") return value.replace(/CA\$/g, currencySymbol()) as T;
	if (Array.isArray(value)) return value.map(inCurrency) as T;
	if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype)
		return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, inCurrency(v)])) as T;
	return value;
}

/** The currency's own symbol, one mark only: "$" for CAD or USD, "₦" for NGN, "€" for EUR. */
export function currencySymbol(currency?: string | null): string {
	const code = currencyOf(currency);
	try {
		const parts = new Intl.NumberFormat("en", {
			style: "currency",
			currency: code,
			currencyDisplay: "narrowSymbol",
		}).formatToParts(0);
		return parts.find((part) => part.type === "currency")?.value ?? code;
	} catch {
		return code;
	}
}

/** "$9,393.01" in the organization's currency. Amounts arrive from the API as decimal strings; they are never parsed into floats for maths. */
export function formatMoney(amount: string | number | null | undefined, currency?: string | null): string {
	if (amount === null || amount === undefined || amount === "") return "";
	const symbol = currencySymbol(currency);
	const prefix = /^[A-Z]{3}$/.test(symbol) ? `${symbol} ` : symbol;
	return `${amount.toString().startsWith("-") ? "-" : ""}${prefix}${formatNumber(amount.toString().replace(/^-/, ""), 2)}`;
}

/** Groups thousands and fixes the decimals without floating-point rounding: "9393.005" → "9,393.01". */
export function formatNumber(value: string | number, decimals = 2): string {
	const text = value.toString().trim();
	const negative = text.startsWith("-");
	const [whole = "0", fraction = ""] = text.replace(/^[-+]/, "").split(".");
	let digits = BigInt((whole || "0") + fraction.padEnd(decimals + 1, "0").slice(0, decimals + 1));
	digits = (digits + 5n) / 10n; // round half up on the extra digit
	const units = digits.toString().padStart(decimals + 1, "0");
	const int = units.slice(0, units.length - decimals) || "0";
	const dec = decimals ? `.${units.slice(units.length - decimals)}` : "";
	const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
	return `${negative && digits !== 0n ? "-" : ""}${grouped}${dec}`;
}

/** D-12 status line: "Not sent yet · Sophie · 8 Dec 2026, 09:05". Parts that are missing are left out. */
export function statusLine(status: string, who?: string | null, when?: DateInput): string {
	return [status, who, formatDateTime(when)].filter(Boolean).join(" · ");
}

/** Thousands commas on a plain number, decimals kept as given (no rounding): "1234567.5" → "1,234,567.5". Anything
 * that is not a plain number (a code, a date, "38 h") is returned as it is. */
export function groupDigits(value: unknown): string {
	const text = value == null ? "" : String(value);
	const match = /^(-?)(\d+)(\.\d*)?$/.exec(text);
	if (!match) return text;
	return `${match[1]}${match[2]!.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${match[3] ?? ""}`;
}

/** One form of a record for "has it changed?": empty values dropped, numbers as numbers, keys sorted. */
export function sameRecord(a: unknown, b: unknown): boolean {
	return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}
function canonical(value: unknown): unknown {
	if (value === null || value === undefined || value === "") return undefined;
	if (typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value.trim())) return Number(value);
	if (Array.isArray(value)) {
		const rows = value.map(canonical).filter((row) => row !== undefined);
		return rows.length ? rows : undefined;
	}
	if (typeof value === "object") {
		const out: Record<string, unknown> = {};
		for (const key of Object.keys(value as object).sort()) {
			const v = canonical((value as Record<string, unknown>)[key]);
			if (v !== undefined) out[key] = v;
		}
		return Object.keys(out).length ? out : undefined;
	}
	return value === false ? undefined : value;
}
