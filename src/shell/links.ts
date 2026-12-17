import { doctypeFor } from "../modules/documents/doctypes";

// Where a record opens: its app page when the user is in the app (/app/r redirects to the right screen), the
// classic desk page only from the classic desk.
export function recordLink(doctype: string, name: string, from: string): string {
	if (from.startsWith("/app")) return `/app/r/${encodeURIComponent(doctype)}/${encodeURIComponent(name)}`;
	return `${doctypeFor(doctype)!.path}/${encodeURIComponent(name)}`;
}
