import { apiRequest } from "../../api/client";
import type { UserRow } from "../../pages/users/users.api";

// One call the existing helpers do not cover: a person's roles (PUT /users/:id/roles).
export const setUserRoles = (id: string, roleIds: string[]) =>
	apiRequest<UserRow>(`/users/${encodeURIComponent(id)}/roles`, {
		auth: true,
		method: "PUT",
		body: { roleIds },
	});
