import type { RouteRecordRaw } from "vue-router";

// INBOX.1 (orange): the approvals inbox. INBOX.2 and INBOX.3.x are red and stay placeholders.
export const routes: RouteRecordRaw[] = [
	{
		path: "home/approvals",
		component: () => import("./InboxApprovals.vue"),
		meta: { title: "Drafts to submit" },
	},
	{
		path: "home/workflow-approvals",
		component: () => import("./WorkflowApprovals.vue"),
		meta: { title: "Approvals" },
	},
];
