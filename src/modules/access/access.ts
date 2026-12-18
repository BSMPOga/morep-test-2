import { ref } from "vue";
import type { Action, PermissionGrant, Resource } from "../../shared";
import { apiRequest } from "../../api/client";

// What the signed-in user may do, from GET /users/me/permissions. The API enforces every rule. The UI uses this only
// to show or hide controls.
export const grants = ref<PermissionGrant[]>([]);

export function can(resource: Resource, action: Action): boolean {
	return grants.value.some((grant) => grant.resource === resource && grant.actions.includes(action));
}

// One load at a time (the app and the shell both ask at sign-in), retried a few times so a request that fails just
// after signing in (a token still settling) does not leave the menu showing Home only. A sign-out in between wins.
let pending: Promise<void> | null = null;
let session = 0;
export function loadGrants(): Promise<void> {
	if (pending) return pending;
	const mine = session;
	pending = (async () => {
		for (let attempt = 0; ; attempt++) {
			try {
				const rows = await apiRequest<PermissionGrant[]>("/users/me/permissions", { auth: true });
				if (mine === session) grants.value = rows;
				return;
			} catch (cause) {
				if (attempt >= 3 || mine !== session) throw cause;
				await new Promise((resolve) => setTimeout(resolve, 400 * 2 ** attempt));
			}
		}
	})().finally(() => (pending = null));
	return pending;
}

export function clearGrants(): void {
	session += 1;
	pending = null;
	grants.value = [];
}
