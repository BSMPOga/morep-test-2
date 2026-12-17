import { describe, expect, it } from "vitest";
import {
	currencySymbol,
	setOrganizationCurrency,
	groupDigits,
	formatDate,
	formatDateTime,
	formatMoney,
	formatNumber,
	parseDate,
	statusLine,
} from "./format";

describe("format", () => {
	it("always shows the year (D-25) and 24 h time (D-12)", () => {
		expect(formatDate("2026-12-08")).toBe("8 Dec 2026");
		expect(formatDateTime(new Date(2026, 11, 8, 9, 5))).toBe("8 Dec 2026, 09:05");
		expect(formatDate("")).toBe("");
		expect(formatDate("not a date")).toBe("");
	});

	it("parses typed dates back to ISO days", () => {
		expect(parseDate("11 Dec 2026")).toBe("2026-12-11");
		expect(parseDate("11 december 2026")).toBe("2026-12-11");
		expect(parseDate("2026-12-11")).toBe("2026-12-11");
		expect(parseDate("31 Feb 2026")).toBeNull();
		expect(parseDate("tomorrow")).toBeNull();
	});

	it("formats money the Morep way without float maths", () => {
		expect(formatMoney("9393.01")).toBe("$9,393.01");
		expect(formatMoney("1250", "NGN")).toBe("₦1,250.00");
		expect(formatMoney("-41.205")).toBe("-$41.21");
		expect(formatNumber("0.004")).toBe("0.00");
		expect(formatNumber("1234567.5", 0)).toBe("1,234,568");
		expect(currencySymbol("CAD")).toBe("$");
		setOrganizationCurrency("NGN");
		expect(formatMoney("5", "USD")).toBe("₦5.00");
		setOrganizationCurrency(null);
	});

	it("builds the status line from the parts it has", () => {
		expect(statusLine("Not sent yet", "Sophie", new Date(2026, 11, 8, 9, 5))).toBe(
			"Not sent yet · Sophie · 8 Dec 2026, 09:05",
		);
		expect(statusLine("Draft")).toBe("Draft");
	});
});

describe("groupDigits", () => {
	it("adds thousands commas without rounding and leaves anything else alone", () => {
		expect(groupDigits("132147782.24")).toBe("132,147,782.24");
		expect(groupDigits("-1234.5")).toBe("-1,234.5");
		expect(groupDigits("1234.")).toBe("1,234.");
		expect(groupDigits(999)).toBe("999");
		expect(groupDigits("MAT-STE-0001")).toBe("MAT-STE-0001");
		expect(groupDigits("2026-12-16")).toBe("2026-12-16");
		expect(groupDigits(null)).toBe("");
	});
});
