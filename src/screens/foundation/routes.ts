import type { RouteRecordRaw } from "vue-router";

// Foundation package: the persona homes (HOME.1–14). The shell itself is the /app layout.
export const routes: RouteRecordRaw[] = [
	{ path: "home", component: () => import("../home/HomePage.vue"), meta: { title: "My work today" } },
];
