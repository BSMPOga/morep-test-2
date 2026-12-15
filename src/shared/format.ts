// Display formats from the decision log: dates always show day, month and year (D-25), times are 24 h (D-12),
// money shows the currency the Morep way (CA$, US$), codes use tabular figures. Pure functions, no Vue.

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

const SYMBOLS: Record<string, string> = { CAD: "CA$", USD: "US$", NGN: "NGN " };

/** Currency prefix as shown in labels and field adornments: "CA$", "US$". */
export function currencySymbol(currency = "CAD"): string {
	return (SYMBOLS[currency] ?? `${currency} `).trim();
}

/** "CA$9,393.01". Amounts arrive from the API as decimal strings; they are never parsed into floats for maths. */
export function formatMoney(amount: string | number | null | undefined, currency = "CAD"): string {
	if (amount === null || amount === undefined || amount === "") return "";
	const prefix = SYMBOLS[currency] ?? `${currency} `;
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
