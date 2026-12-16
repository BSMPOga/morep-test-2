import { computed, ref } from "vue";
import { apiRequest } from "../api/client";
import { accessToken } from "../session";
import { setOrganizationCurrency } from "../shared/format";
import { grants, loadGrants } from "../modules/access/access";
import { getCompany, type Company } from "../modules/company/company.api";
import { inferPersona, personaByKey, type Persona } from "./personas";
import { MODULES, type NavModule } from "./nav";

// Who is signed in, for the shell: name (from /users/options by the token's user id), company and grants.
export const me = ref<{ id: string; name: string } | null>(null);
export const company = ref<Company | null>(null);
export const loaded = ref(false);
const PIN_KEY = "morep.persona";
export const pinnedPersona = ref<string | null>(readPin());

function readPin(): string | null {
	try {
		return localStorage.getItem(PIN_KEY);
	} catch {
		return null;
	}
}
export function pinPersona(key: string | null) {
	pinnedPersona.value = key;
	try {
		if (key) localStorage.setItem(PIN_KEY, key);
		else localStorage.removeItem(PIN_KEY);
	} catch {
		// storage blocked: keep for this page view
	}
}

// The user id inside the access token (`sub`). The token is only read, never trusted: the API checks it.
export function tokenUserId(token: string | null): string | null {
	if (!token) return null;
	try {
		const part = token.split(".")[1] ?? "";
		const json = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))) as { sub?: unknown };
		return typeof json.sub === "string" ? json.sub : null;
	} catch {
		return null;
	}
}

export async function loadMe(): Promise<void> {
	const id = tokenUserId(accessToken.value);
	const [, companyRow, users] = await Promise.all([
		loadGrants(),
		getCompany().catch(() => null),
		id
			? apiRequest<{ id: string; name: string }[]>(`/users/options?ids=${id}&limit=1`, { auth: true }).catch(
					() => [],
				)
			: Promise.resolve([]),
	]);
	company.value = companyRow;
	setOrganizationCurrency(companyRow?.currency);
	me.value = users[0] ?? (id ? { id, name: "" } : null);
	loaded.value = true;
}

export function resetMe() {
	me.value = null;
	company.value = null;
	setOrganizationCurrency(null);
	loaded.value = false;
}

export const persona = computed<Persona>(
	() => personaByKey(pinnedPersona.value) ?? inferPersona(grants.value),
);
export const firstName = computed(() => me.value?.name.split(" ")[0] || persona.value.name);
export const initials = computed(() => {
	const parts = (me.value?.name || persona.value.name).split(" ").filter(Boolean);
	return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "")).toUpperCase();
});

// Rail modules: those the person's grants reach. A pinned persona narrows it to that persona's rail (IA.2).
export const railModules = computed<NavModule[]>(() => {
	const reach = (m: NavModule) =>
		m.resources === "any" ||
		m.resources.some((r) => grants.value.some((g) => g.resource === r && g.actions.length));
	const pinned = personaByKey(pinnedPersona.value);
	return MODULES.filter((m) => reach(m) && (!pinned || pinned.rail.includes(m.key)));
});
