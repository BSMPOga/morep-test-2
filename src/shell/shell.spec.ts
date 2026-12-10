import { describe, expect, it } from "vitest";
import { MODULES, jobOfPath, moduleOfPath } from "./nav";
import { inferPersona, PERSONAS } from "./personas";
import { tokenUserId } from "./me";
import { modeFor } from "./breakpoint";
import { appRoutes } from "./routes";
import { SCREEN_ROUTES } from "./screen-routes";
import type { PermissionGrant } from "../shared";

const all = (
	resource: PermissionGrant["resource"],
	...actions: PermissionGrant["actions"]
): PermissionGrant => ({ resource, actions });

describe("navigation", () => {
	it("has the ten rail modules of IA.2 in order", () => {
		expect(MODULES.map((m) => m.label)).toEqual([
			"Home",
			"Buying",
			"Stock",
			"Sales",
			"Finance",
			"Production",
			"Projects",
			"Assets",
			"Reports",
			"Settings",
		]);
	});
	it("finds the module and the deepest job of a URL", () => {
		expect(moduleOfPath("/app/buying/purchase-orders/new")?.key).toBe("buying");
		expect(jobOfPath("/app/buying/purchase-orders/new")?.label).toBe("Purchase orders");
		expect(jobOfPath("/app/home")?.label).toBe("My work today");
	});
	it("routes every menu job and every Figma screen route", () => {
		const paths = new Set(appRoutes.map((r) => "/app/" + r.path));
		for (const m of MODULES)
			for (const g of m.groups)
				for (const j of g.jobs) expect(paths.has(j.to) || paths.has(j.to + "/")).toBe(true);
		for (const route of Object.keys(SCREEN_ROUTES)) expect(paths.has(route)).toBe(true);
	});
});

describe("personas", () => {
	it("has the 14 personas of the design", () => expect(PERSONAS).toHaveLength(14));
	it("picks the persona from the grants, most specific first", () => {
		expect(inferPersona([all("accounts", "read", "approve")]).key).toBe("claire");
		expect(inferPersona([all("accounts", "read", "create", "write")]).key).toBe("emily");
		expect(inferPersona([all("core", "read", "write")]).key).toBe("marc");
		expect(inferPersona([all("buying", "read", "approve")]).key).toBe("raj");
		expect(inferPersona([all("stock", "read")]).key).toBe("liam");
		expect(inferPersona([]).key).toBe("aisha");
	});
});

describe("shell", () => {
	it("reads the user id from the access token without trusting it", () => {
		const token = ["x", btoa(JSON.stringify({ sub: "u-1" })), "y"].join(".");
		expect(tokenUserId(token)).toBe("u-1");
		expect(tokenUserId("garbage")).toBeNull();
	});
	it("uses the IA.5 breakpoints", () => {
		expect(modeFor(1440)).toBe("desktop");
		expect(modeFor(1280)).toBe("folded");
		expect(modeFor(1180)).toBe("folded");
		expect(modeFor(390)).toBe("phone");
	});
});
