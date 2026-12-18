import { customSlug } from "../shared/customization";
import { customDocumentsPath } from "../modules/customization/customization";
import type { RouteRecordRaw } from "vue-router";
import { MODULES } from "./nav";
import { SCREEN_ROUTES } from "./screen-routes";
import { MASTERS } from "../modules/masters/definitions";
import { FINANCE_DOCUMENTS, FINANCE_MASTERS } from "../screens/accounts/routes";
import { MANUFACTURING_DOCUMENTS, MANUFACTURING_MASTERS } from "../screens/manufacturing/routes";
import { PROJECTS_DOCUMENTS, PROJECTS_MASTERS } from "../screens/projects/routes";
import { ASSETS_DOCUMENTS, ASSETS_MASTERS } from "../screens/assets/routes";

// The /app routes. Each package adds its screens in src/screens/<package>/routes.ts (an exported `routes` array of
// paths under /app, e.g. "buying/purchase-orders/new"); they are picked up here, so packages never edit this file.
// Every menu job and every Figma screen route that no package claims yet opens the "Not available yet" screen.
const notAvailable = () => import("../layouts/NotAvailable.vue");

const packageModules = import.meta.glob<{ routes: RouteRecordRaw[] }>("../screens/*/routes.ts", {
	eager: true,
});
const packageRoutes: RouteRecordRaw[] = Object.values(packageModules).flatMap((m) => m.routes);
// Every master no package gives a screen of its own still opens in the app (Setup records links here): a Morep
// list and form under /app/settings/records/<slug>.
const ownDoctypes = new Set(packageRoutes.map((r) => r.meta?.doctype).filter(Boolean));
const recordRoutes: RouteRecordRaw[] = MASTERS.filter((m) => !ownDoctypes.has(m.doctype)).flatMap((m) => {
	const path = `settings/records/${m.path.replace(/^\/desk\//, "")}`;
	const meta = { title: m.label, doctype: m.doctype, listPath: `/app/${path}` };
	return [
		{ path, component: () => import("../pages/masters/MasterList.vue"), meta },
		{ path: `${path}/new`, component: () => import("../pages/masters/MasterForm.vue"), meta },
		{ path: `${path}/:id`, component: () => import("../pages/masters/MasterForm.vue"), meta },
	];
});
const claimed: RouteRecordRaw[] = [...packageRoutes, ...recordRoutes];
// A doctype's app list (the first screen that declares it), for /app/l/<doctype>.
const appLists: Record<string, string> = {};
for (const r of claimed) {
	const doctype = r.meta?.doctype as string | undefined;
	const listPath = r.meta?.listPath as string | undefined;
	if (doctype && listPath && !(doctype in appLists)) appLists[doctype] = listPath;
}
const taken = new Set(claimed.map((r) => r.path));
const packageRecords = Object.fromEntries(
	[
		...FINANCE_MASTERS,
		...FINANCE_DOCUMENTS,
		...MANUFACTURING_MASTERS,
		...MANUFACTURING_DOCUMENTS,
		...PROJECTS_MASTERS,
		...PROJECTS_DOCUMENTS,
		...ASSETS_MASTERS,
		...ASSETS_DOCUMENTS,
	].map(({ doctype, path }) => [doctype, (name: string) => `/app/${path}/${encodeURIComponent(name)}`]),
);
// Any package screen that opens one record of a doctype (meta.doctype, path ending in /:name or /:id).
const claimedRecords = Object.fromEntries(
	claimed
		.filter((r) => typeof r.meta?.doctype === "string" && /\/:(name|id)$/.test(r.path))
		.reverse()
		.map((r) => [
			r.meta!.doctype as string,
			(name: string) => `/app/${r.path.replace(/:(name|id)$/, encodeURIComponent(name))}`,
		]),
);
const appRecordRoutes: Record<string, (name: string) => string> = {
	...claimedRecords,
	...packageRecords,
	Asset: (name) => `/app/assets/${encodeURIComponent(name)}`,
	BOM: (name) => `/app/production/boms/${encodeURIComponent(name)}`,
	Customer: (name) => `/app/sales/customers/${encodeURIComponent(name)}`,
	"Customer Group": (name) => `/app/sales/customer-groups/${encodeURIComponent(name)}`,
	"Job Card": (name) => `/app/production/job-card-details/${encodeURIComponent(name)}`,
	"Journal Entry": (name) => `/app/finance/journals/${encodeURIComponent(name)}`,
	"Landed Cost Voucher": (name) => `/app/stock/landed-costs/${encodeURIComponent(name)}`,
	Location: (name) => `/app/assets/locations/${encodeURIComponent(name)}`,
	"Payment Entry": (name) => `/app/finance/collect/${encodeURIComponent(name)}`,
	"Pick List": (name) => `/app/stock/pick/${encodeURIComponent(name)}`,
	"Price List": (name) => `/app/stock/price-lists/${encodeURIComponent(name)}`,
	"Pricing Rule": (name) => `/app/sales/pricing-rules/${encodeURIComponent(name)}`,
	Project: (name) => `/app/projects/${encodeURIComponent(name)}`,
	"Purchase Invoice": (name) => `/app/finance/supplier-invoices/${encodeURIComponent(name)}`,
	"Purchase Order": (name) => `/app/buying/purchase-orders/${encodeURIComponent(name)}`,
	"Purchase Receipt": (name) => `/app/stock/goods-received/${encodeURIComponent(name)}`,
	Quotation: (name) => `/app/sales/quotes/${encodeURIComponent(name)}`,
	"Request for Quotation": (name) => `/app/buying/rfq/${encodeURIComponent(name)}`,
	Routing: (name) => `/app/production/routings/${encodeURIComponent(name)}`,
	"Sales Invoice": (name) => `/app/sales/invoices/new?id=${encodeURIComponent(name)}`,
	"Sales Order": (name) => `/app/sales/orders/${encodeURIComponent(name)}`,
	Shipment: (name) => `/app/stock/dispatches/${encodeURIComponent(name)}`,
	"Material Request": (name) => `/app/buying/request-details/${encodeURIComponent(name)}`,
	Supplier: (name) => `/app/buying/suppliers/${encodeURIComponent(name)}`,
	"Supplier Group": (name) => `/app/buying/supplier-groups/${encodeURIComponent(name)}`,
	"Supplier Quotation": (name) => `/app/buying/supplier-quotes/${encodeURIComponent(name)}`,
	Warehouse: (name) => `/app/stock/warehouses/${encodeURIComponent(name)}`,
	"Work Order": (name) => `/app/production/work-orders/${encodeURIComponent(name)}`,
	Workstation: (name) => `/app/production/workstations/${encodeURIComponent(name)}`,
	"Putaway Rule": (name) => `/app/stock/putaway-rules/${encodeURIComponent(name)}`,
	Item: (name) => `/app/stock/items/${encodeURIComponent(name)}`,
	"Packing Slip": (name) => `/app/stock/slips/${encodeURIComponent(name)}`,
	"Delivery Note": (name) => `/app/stock/note/${encodeURIComponent(name)}`,
	"Stock Reconciliation": (name) => `/app/stock/count/${encodeURIComponent(name)}`,
	"Stock Entry": (name) => `/app/stock/entries/${encodeURIComponent(name)}`,
	"Item Group": (name) => `/app/stock/item-groups/${encodeURIComponent(name)}`,
	UOM: (name) => `/app/stock/uoms/${encodeURIComponent(name)}`,
	"Item Price": (name) => `/app/stock/item-prices/${encodeURIComponent(name)}`,
	Batch: (name) => `/app/stock/batches/${encodeURIComponent(name)}`,
	"Serial No": (name) => `/app/stock/serial/${encodeURIComponent(name)}`,
	"Quality Inspection": (name) => `/app/stock/inspections/${encodeURIComponent(name)}`,
	"Quality Inspection Template": (name) => `/app/stock/inspections/template/${encodeURIComponent(name)}`,
	"Quality Inspection Parameter": (name) => `/app/stock/inspections/criteria/${encodeURIComponent(name)}`,
};

const placeholders: RouteRecordRaw[] = [];
// The /app paths that open "Not available yet", so tests can tell a real screen from a placeholder.
export const placeholderPaths = () => new Set(placeholders.map((route) => route.path));
const add = (full: string) => {
	const path = full.replace(/^\/app\/?/, "");
	if (taken.has(path)) return;
	taken.add(path);
	placeholders.push({ path, component: notAvailable });
};
for (const module of MODULES) for (const group of module.groups) for (const job of group.jobs) add(job.to);
for (const route of Object.keys(SCREEN_ROUTES)) add(route);
for (const extra of ["/app/help", "/app/home/preferences", "/app/home/delegation", "/app/home/access"])
	add(extra);

// /app/r/<doctype>/<name>: the record's Morep page.
const recordRoute: RouteRecordRaw = {
	path: "r/:doctype/:name",
	redirect: (to) => {
		const doctype = String(to.params.doctype);
		const name = String(to.params.name);
		const appRoute = appRecordRoutes[doctype];
		// Never the classic desk: an app user must stay in the app (records.spec checks every doctype has a page).
		// Any other doctype is a custom DocType: its record under Custom documents.
		return appRoute
			? appRoute(name)
			: `${customDocumentsPath}/${customSlug(doctype)}/${encodeURIComponent(name)}`;
	},
};

export const appRoutes: RouteRecordRaw[] = [
	{ path: "", redirect: "/app/home" },
	...claimed,
	recordRoute,
	// /app/l/<doctype>: the doctype's app list.
	{
		path: "l/:doctype",
		redirect: (to) => appLists[String(to.params.doctype)] ?? "/app/settings/setup-records",
	},
	{
		path: "dev/components",
		component: () => import("../screens/dev/ComponentsPage.vue"),
		meta: { title: "Components" },
	},
	{
		path: "dev/patterns",
		component: () => import("../screens/dev/PatternsPage.vue"),
		meta: { title: "Patterns" },
	},
	...placeholders,
	{ path: ":pathMatch(.*)*", component: notAvailable, meta: { title: "Page not found", notFound: true } },
];
