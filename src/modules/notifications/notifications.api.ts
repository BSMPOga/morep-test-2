import { ref } from "vue";
import { apiRequest } from "../../api/client";
import type { NotificationLogRow } from "../../shared/notifications";

// The signed-in user's bell (docs/modules/notifications.md in the API). One shared state, so the top bar and Home
// show the same list.
export interface Bell {
	rows: NotificationLogRow[];
	unread: number;
}
export const getBell = () => apiRequest<Bell>("/notifications", { auth: true });
export const markRead = (id: string) =>
	apiRequest<Bell>(`/notifications/${id}/read`, { auth: true, method: "POST" });
export const markAllRead = () => apiRequest<Bell>("/notifications/read-all", { auth: true, method: "POST" });

export const bell = ref<Bell>({ rows: [], unread: 0 });
export async function refreshBell(next?: Promise<Bell>) {
	try {
		bell.value = await (next ?? getBell());
	} catch {
		// Keeps the last entries; the next poll tries again.
	}
}

// A notification's record in the app: the API's path names the classic desk page, so open the record by doctype.
export const notificationLink = (row: NotificationLogRow) =>
	`/app/r/${encodeURIComponent(row.documentType)}/${encodeURIComponent(row.documentName)}`;
