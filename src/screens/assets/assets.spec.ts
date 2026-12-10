import { describe, expect, it } from "vitest";
import { assetStatusView, logStatusView, monthName, openFor, sumMoney, weekOf } from "./assets";

describe("asset screen helpers", () => {
	it("maps computed asset statuses to chips", () => {
		expect(assetStatusView("Partially Depreciated")).toEqual({ label: "In use", tone: "success" });
		expect(assetStatusView("Out of Order")).toEqual({ label: "In repair", tone: "warning" });
		expect(assetStatusView("Whatever").label).toBe("Whatever");
		expect(logStatusView("Overdue").tone).toBe("danger");
	});
	it("finds the week and month", () => {
		expect(weekOf("2026-12-16")).toEqual({ start: "2026-12-14", end: "2026-12-20" });
		expect(weekOf("2026-12-13")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
		expect(monthName("2026-12-31")).toBe("December");
	});
	it("says how long a stop has been open", () => {
		const now = new Date("2026-12-11T08:30:00Z").getTime();
		expect(openFor("2026-12-11T07:55:00Z", now)).toBe("Open 35 min");
		expect(openFor("2026-12-11T05:25:00Z", now)).toBe("Open 3 h 5 min");
		expect(openFor("2026-12-08T08:30:00Z", now)).toBe("Open 3 days");
	});
	it("adds money without float drift", () => {
		expect(sumMoney(["0.10", "0.20", null, "1000"])).toBe("1000.30");
	});
});
