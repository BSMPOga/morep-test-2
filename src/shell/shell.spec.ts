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
	it("routes customer and pricing masters and financial statements to their existing implementations", () => {
		const customers = appRoutes.find((route) => route.path === "sales/customers");
		expect(customers?.meta).toMatchObject({ doctype: "Customer", listPath: "/app/sales/customers" });
		expect(appRoutes.some((route) => route.path === "sales/customers/new")).toBe(true);
		expect(appRoutes.some((route) => route.path === "sales/customers/:id")).toBe(true);
		const pricingRules = appRoutes.find((route) => route.path === "sales/pricing-rules");
		expect(pricingRules?.meta).toMatchObject({
			doctype: "Pricing Rule",
			listPath: "/app/sales/pricing-rules",
		});
		expect(appRoutes.some((route) => route.path === "sales/pricing-rules/new")).toBe(true);
		expect(appRoutes.some((route) => route.path === "sales/pricing-rules/:id")).toBe(true);
		expect(appRoutes.some((route) => route.path === "finance/statements")).toBe(true);
	});
	it("routes Quotes through the live list and preserves the quote workflow", () => {
		expect(appRoutes.find((route) => route.path === "sales/quotes")?.meta).toMatchObject({
			doctype: "Quotation",
			listPath: "/app/sales/quotes",
			detailPath: "/app/sales/quotes",
			createPath: "/app/sales/quotes/new",
		});
		expect(appRoutes.some((route) => route.path === "sales/quotes/new")).toBe(true);
		expect(appRoutes.some((route) => route.path === "sales/quotes/:name")).toBe(true);
	});
	it("routes Sales Orders through the live list and preserves the existing order workflow", () => {
		expect(appRoutes.find((route) => route.path === "sales/orders")?.meta).toMatchObject({
			doctype: "Sales Order",
			listPath: "/app/sales/orders",
			detailPath: "/app/sales/orders",
			createPath: "/app/sales/orders/new",
		});
		expect(appRoutes.some((route) => route.path === "sales/orders/new")).toBe(true);
		expect(appRoutes.some((route) => route.path === "sales/orders/:id")).toBe(true);
	});
	it("routes the Projects list and create/edit forms while retaining the project cockpit", () => {
		const projects = appRoutes.find((route) => route.path === "projects");
		expect(projects?.meta).toMatchObject({ doctype: "Project", listPath: "/app/projects" });
		expect(appRoutes.some((route) => route.path === "projects/new")).toBe(true);
		expect(appRoutes.some((route) => route.path === "projects/:id/edit")).toBe(true);
		expect(appRoutes.some((route) => route.path === "projects/:id")).toBe(true);
	});
	it("routes Journals through the existing transaction list and document detail screens", () => {
		const journals = appRoutes.find((route) => route.path === "finance/journals");
		expect(journals?.meta).toMatchObject({
			doctype: "Journal Entry",
			listPath: "/app/finance/journals",
			detailPath: "/app/finance/journals",
			createPath: "/app/finance/journals/new",
		});
		expect(appRoutes.some((route) => route.path === "finance/journals/new")).toBe(true);
		expect(appRoutes.some((route) => route.path === "finance/journals/:name")).toBe(true);
	});
	it("routes Work Orders and Job Cards to transaction details without replacing floor actions", () => {
		expect(appRoutes.find((route) => route.path === "production/work-orders")?.meta).toMatchObject({
			doctype: "Work Order",
			listPath: "/app/production/work-orders",
		});
		expect(appRoutes.some((route) => route.path === "production/work-orders/:name")).toBe(true);
		expect(appRoutes.find((route) => route.path === "production/job-cards")?.meta).toMatchObject({
			doctype: "Job Card",
			detailPath: "/app/production/job-card-details",
			createEnabled: false,
		});
		expect(appRoutes.some((route) => route.path === "production/job-card-details/:name")).toBe(true);
		expect(appRoutes.some((route) => route.path === "production/job-cards/:id")).toBe(true);
	});
	it("routes Bills of Materials through the full list and detail form", () => {
		expect(appRoutes.find((route) => route.path === "production/boms")?.meta).toMatchObject({
			doctype: "BOM",
			listPath: "/app/production/boms",
			detailPath: "/app/production/boms",
			createPath: "/app/production/boms/new",
		});
		expect(appRoutes.some((route) => route.path === "production/boms/new")).toBe(true);
		expect(appRoutes.some((route) => route.path === "production/boms/:name")).toBe(true);
	});
	it("routes Routings and Workstations to their API-backed master forms", () => {
		for (const [slug, doctype, title] of [
			["routings", "Routing", "Routings"],
			["workstations", "Workstation", "Workstations"],
		]) {
			expect(appRoutes.find((route) => route.path === `production/${slug}`)?.meta).toMatchObject({
				title,
				doctype,
				listPath: `/app/production/${slug}`,
			});
			expect(appRoutes.some((route) => route.path === `production/${slug}/new`)).toBe(true);
			expect(appRoutes.some((route) => route.path === `production/${slug}/:id`)).toBe(true);
		}
	});
	it("routes Locations to their API-backed master forms", () => {
		expect(appRoutes.find((route) => route.path === "assets/locations")?.meta).toMatchObject({
			title: "Locations",
			doctype: "Location",
			listPath: "/app/assets/locations",
		});
		expect(appRoutes.some((route) => route.path === "assets/locations/new")).toBe(true);
		expect(appRoutes.some((route) => route.path === "assets/locations/:id")).toBe(true);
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
		expect(modeFor(1180)).toBe("tablet");
		expect(modeFor(1024)).toBe("tablet");
		expect(modeFor(1000)).toBe("folded");
		expect(modeFor(390)).toBe("phone");
	});
});
