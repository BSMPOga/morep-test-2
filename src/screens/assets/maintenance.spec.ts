import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearSession, setSession } from "../../session";
import { completeTask, openLogs } from "./assets.api";

const json = (body: unknown) =>
	new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });

beforeEach(() => setSession({ accessToken: "tok", refreshToken: "ref" }));
afterEach(() => {
	vi.unstubAllGlobals();
	clearSession();
});

describe("maintenance tasks", () => {
	it("list every plan task whatever its date, with or without an open log", async () => {
		const plan = {
			id: "P1",
			name: "P1",
			assetId: "A1",
			tasks: [
				{ id: "T1", maintenanceTask: "Oil", startDate: "2099-01-01", assignToId: null },
				{ id: "T2", maintenanceTask: "Old", startDate: "2020-01-01", maintenanceStatus: "Cancelled" },
			],
		};
		vi.stubGlobal(
			"fetch",
			vi.fn(async (url: string) => {
				const path = decodeURIComponent(String(url));
				if (path.includes("/masters/Asset Maintenance/page")) return json({ rows: [{ id: "P1" }], total: 1 });
				if (path.includes("/masters/Asset Maintenance/P1")) return json(plan);
				if (path.includes("/documents/Asset Maintenance Log/page")) return json({ rows: [], total: 0 });
				if (path.includes("/assets/options")) return json([{ id: "A1", name: "Forklift" }]);
				return json([]);
			}),
		);
		const tasks = await openLogs();
		expect(tasks.map((t) => [t.assetName, t.task, t.due, t.name])).toEqual([
			["Forklift", "Oil", "2099-01-01", ""],
		]);
	});

	it("open a log for a task that has none, then complete and submit it", async () => {
		const fetchMock = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) =>
			json({ id: "L1", name: "LOG-1", doctype: "Asset Maintenance Log", docstatus: 0 }),
		);
		vi.stubGlobal("fetch", fetchMock);
		const task = {
			key: "T1",
			name: "",
			planId: "P1",
			taskId: "T1",
			assetName: "",
			due: "",
			status: "",
			task: "",
			who: "",
		};
		await completeTask(task, "2026-12-17", "Changed oil");
		const calls = fetchMock.mock.calls.map(([url, init]) => [
			decodeURIComponent(String(url)).split("/documents/")[1],
			(init as RequestInit | undefined)?.method,
		]);
		expect(calls).toEqual([
			["Asset Maintenance Log", "POST"],
			["Asset Maintenance Log/LOG-1", "PUT"],
			["Asset Maintenance Log/LOG-1/submit", "POST"],
		]);
	});
});
