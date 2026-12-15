import type { ModuleKey } from "./nav";
import type { PermissionGrant, Resource } from "../shared";

// The 14 personas of the design (D-20, IA.2/IA.3). The API has no persona or role names for the signed-in user
// (api-gaps.md: GET /users/me), so the home is chosen from the person's grants, and a demo can pin one with
// ?as=<persona> (kept in localStorage). The rail always follows the grants, never the persona alone.
export interface Persona {
	key: string;
	name: string;
	role: string;
	home: string; // Figma HOME.n code
	rail: ModuleKey[];
}
const R = (...keys: ModuleKey[]) => ["home", ...keys] as ModuleKey[];
export const PERSONAS: Persona[] = [
	{ key: "marc", name: "Marc", role: "System Manager", home: "HOME.1", rail: R("settings") },
	{
		key: "claire",
		name: "Claire",
		role: "Finance Manager",
		home: "HOME.2",
		rail: R("buying", "stock", "sales", "finance", "projects", "assets", "reports", "settings"),
	},
	{
		key: "emily",
		name: "Emily",
		role: "Accounts",
		home: "HOME.3",
		rail: R("buying", "sales", "finance", "assets", "reports"),
	},
	{
		key: "raj",
		name: "Raj",
		role: "Approver",
		home: "HOME.4",
		rail: R("buying", "finance", "projects", "reports"),
	},
	{
		key: "sophie",
		name: "Sophie",
		role: "Purchasing",
		home: "HOME.5",
		rail: R("buying", "stock", "reports"),
	},
	{
		key: "jordan",
		name: "Jordan",
		role: "Warehouse",
		home: "HOME.6",
		rail: R("buying", "stock", "production", "reports"),
	},
	{
		key: "daniel",
		name: "Daniel",
		role: "Sales",
		home: "HOME.7",
		rail: R("stock", "sales", "production", "reports"),
	},
	{ key: "grace", name: "Grace", role: "Sales Manager", home: "HOME.8", rail: R("sales", "reports") },
	{
		key: "olivia",
		name: "Olivia",
		role: "Projects",
		home: "HOME.9",
		rail: R("buying", "projects", "reports"),
	},
	{ key: "priya", name: "Priya", role: "Shop floor lead", home: "HOME.10", rail: R("stock", "production") },
	{ key: "tom", name: "Tom", role: "Shop floor", home: "HOME.11", rail: R("production") },
	{
		key: "aisha",
		name: "Aisha",
		role: "Site staff",
		home: "HOME.12",
		rail: R("buying", "stock", "projects"),
	},
	{ key: "liam", name: "Liam", role: "Warehouse", home: "HOME.13", rail: R("stock") },
	{ key: "ana", name: "Ana", role: "Maintenance", home: "HOME.14", rail: R("production", "assets") },
];
export const personaByKey = (key: string | null | undefined) => PERSONAS.find((p) => p.key === key);

const has = (grants: PermissionGrant[], resource: Resource, action: string) =>
	grants.some((g) => g.resource === resource && (g.actions as string[]).includes(action));

// The persona whose jobs best fit what the person may do. Checked most specific first.
export function inferPersona(grants: PermissionGrant[]): Persona {
	const pick = (key: string) => personaByKey(key)!;
	const money = grants.some((g) => g.resource === "accounts");
	if (has(grants, "accounts", "approve")) return pick("claire");
	if (has(grants, "accounts", "write") || has(grants, "accounts", "create")) return pick("emily");
	if (!money && has(grants, "core", "write")) return pick("marc");
	if (has(grants, "buying", "approve")) return pick("raj");
	if (has(grants, "buying", "create")) return pick("sophie");
	if (has(grants, "stock", "create")) return pick("jordan");
	if (has(grants, "selling", "approve")) return pick("grace");
	if (has(grants, "selling", "create")) return pick("daniel");
	if (has(grants, "manufacturing", "approve")) return pick("priya");
	if (has(grants, "manufacturing", "create")) return pick("tom");
	if (has(grants, "projects", "approve")) return pick("olivia");
	if (has(grants, "assets", "create")) return pick("ana");
	if (has(grants, "stock", "read")) return pick("liam");
	return pick("aisha");
}
