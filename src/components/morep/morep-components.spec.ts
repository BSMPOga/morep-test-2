import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { clearSession, setSession } from "../../session";
import {
	MBanner,
	MButton,
	MDocumentChain,
	MField,
	MInput,
	MLinesTable,
	MLinkField,
	MScanPanel,
	MStateView,
	MStatusChip,
	MTable,
	MTimeline,
	ICON_NAMES,
} from "./index";
import { defineComponent, h, ref } from "vue";
import MNewRequestPanel from "./MNewRequestPanel.vue";

const router = createRouter({
	history: createMemoryHistory(),
	routes: [{ path: "/:p(.*)*", component: { render: () => null } }],
});
const global = { plugins: [router] };
afterEach(cleanup);

it("has the 45 icons of the design", () => {
	expect(ICON_NAMES).toHaveLength(45);
});

it("renders the four button variants, and a disabled or loading button cannot be pressed", async () => {
	render(MButton, {
		props: { variant: "primary", disabled: true },
		slots: { default: "Send" },
		global,
	});
	const button = screen.getByRole("button", { name: "Send" });
	expect(button.getAttribute("data-variant")).toBe("primary");
	expect((button as HTMLButtonElement).disabled).toBe(true);
	cleanup();
	render(MButton, {
		props: { variant: "destructive", loading: true },
		slots: { default: "Cancel order" },
		global,
	});
	expect(screen.getByRole("button", { name: /Cancel order/ }).getAttribute("aria-busy")).toBe("true");
});

it("a button with `to` is a link", () => {
	render(MButton, { props: { to: "/app/home" }, slots: { default: "Home" }, global });
	expect(screen.getByRole("link", { name: "Home" }).getAttribute("href")).toBe("/app/home");
});

it("shows a status chip with an icon for every tone except neutral", () => {
	const { container } = render(MStatusChip, { props: { tone: "danger", label: "Blocked" } });
	expect(container.querySelector("svg")).toBeTruthy();
	cleanup();
	const neutral = render(MStatusChip, { props: { label: "Draft" } });
	expect(neutral.container.querySelector("svg")).toBeNull();
});

it("a blocked banner is an alert and shows its reference", () => {
	render(MBanner, { props: { type: "blocked", message: "Payment is held.", reference: "MRP-PAY-014" } });
	expect(screen.getByRole("alert").textContent).toContain("MRP-PAY-014");
});

it("ties a field's label, help and error to its control", () => {
	render(MField, {
		props: { label: "Quantity", error: "Enter more than 0." },
		slots: {
			default: (f: { id: string; describedBy: string; invalid: boolean }) =>
				h(MInput, { id: f.id, describedBy: f.describedBy, invalid: f.invalid }),
		},
	});
	const input = screen.getByLabelText("Quantity");
	expect(input.getAttribute("aria-invalid")).toBe("true");
	expect(
		document.getElementById(input.getAttribute("aria-describedby")!.split(" ")[0]!)?.textContent,
	).toContain("Enter more than 0.");
});

it("shows an amount with its currency and keeps the typed text", async () => {
	const { emitted } = render(MInput, { props: { kind: "amount", currency: "CA$", modelValue: "" } });
	expect(screen.getByText("CA$")).toBeTruthy();
	await fireEvent.update(screen.getByRole("textbox"), "9393.01");
	expect(emitted()["update:modelValue"]?.[0]).toEqual(["9393.01"]);
});

it("renders a table with numbers right-aligned, a status slot and row selection", async () => {
	const rows = [
		{ id: "PO-1", total: "CA$1.00", status: "Draft" },
		{ id: "PO-2", total: "CA$2.00", status: "To receive" },
	];
	const { emitted } = render(MTable, {
		props: {
			caption: "Orders",
			rows,
			selectable: true,
			columns: [
				{ key: "id", label: "Number", kind: "code" },
				{ key: "total", label: "Total", kind: "number" },
				{ key: "status", label: "Status", kind: "status" },
			],
		},
		slots: { "cell-status": ({ row }: { row: { status: string } }) => h("em", row.status) },
		global,
	});
	expect(screen.getByRole("table", { name: "Orders" })).toBeTruthy();
	expect(screen.getByRole("table", { name: "Orders" }).className).toContain("table-auto");
	expect(screen.getByRole("region", { name: "Orders" }).getAttribute("tabindex")).toBe("0");
	expect(screen.getByRole("columnheader", { name: "Number" }).getAttribute("style")).toContain("10rem");
	expect(screen.getByText("CA$2.00").closest("td")?.className).toContain("text-right");
	expect(screen.getByText("To receive").tagName).toBe("EM");
	await fireEvent.click(screen.getByLabelText("Select all rows"));
	expect(emitted()["update:selected"]?.at(-1)).toEqual([["PO-1", "PO-2"]]);
});

it("tints selected rows and lets a column wrap", () => {
	render(MTable, {
		props: {
			caption: "Groups",
			rows: [{ id: "A", links: "Item, Item group, Brand" }],
			selectable: true,
			selected: ["A"],
			columns: [{ key: "links", label: "Records", wrap: true }],
		},
		global,
	});
	const cell = screen.getByText("Item, Item group, Brand").closest("td")!;
	expect(cell.className).toContain("whitespace-normal");
	expect(cell.closest("tr")!.className).toContain("bg-brand-tint");
});

it("edits document lines: typed values, field errors under the cell, add and remove", async () => {
	const { emitted } = render(MLinesTable, {
		props: {
			caption: "Lines",
			modelValue: [
				{ item: "Bolt", qty: "2" },
				{ item: "Nut", qty: "" },
			],
			columns: [
				{ key: "item", label: "Item" },
				{ key: "qty", label: "Quantity", kind: "quantity" },
			],
			errors: { "items.1.qty": "Quantity is required" },
			newLine: () => ({ item: "", qty: "" }),
		},
		global,
	});
	const qty2 = screen.getByLabelText("Quantity, line 2");
	expect(qty2.getAttribute("aria-invalid")).toBe("true");
	expect(screen.getByText("Quantity is required")).toBeTruthy();
	await fireEvent.update(screen.getByLabelText("Quantity, line 1"), "5");
	expect(emitted()["update:modelValue"]?.at(-1)).toEqual([
		[
			{ item: "Bolt", qty: "5" },
			{ item: "Nut", qty: "" },
		],
	]);
	await fireEvent.click(screen.getByRole("button", { name: "Remove line 2" }));
	expect((emitted()["update:modelValue"]?.at(-1) as unknown[][])[0]).toHaveLength(1);
	await fireEvent.click(screen.getByRole("button", { name: "Add a line" }));
	// Without a parent v-model the lines are kept locally: 2 lines, minus one, plus one.
	expect((emitted()["update:modelValue"]?.at(-1) as unknown[][])[0]).toHaveLength(2);
});

it("keeps wide editable columns readable and scrollable instead of squeezing headers together", () => {
	render(MLinesTable, {
		props: {
			caption: "Items",
			modelValue: [],
			columns: [
				{ key: "itemId", label: "Item" },
				{ key: "qty", label: "Quantity", kind: "quantity" },
				{ key: "uomId", label: "Unit of Measure" },
				{ key: "discountPercentage", label: "Discount (%)", kind: "amount" },
				{ key: "rate", label: "Rate", kind: "amount" },
				{ key: "warehouseId", label: "Warehouse" },
				{ key: "deliveryDate", label: "Delivery Date" },
				{ key: "amount", label: "Amount", kind: "amount" },
			],
		},
		global,
	});

	expect(screen.getByRole("table", { name: "Items" }).className).toContain("table-auto");
	expect(screen.getByRole("region", { name: "Items" }).getAttribute("tabindex")).toBe("0");
	expect(screen.getByRole("columnheader", { name: "Item" }).getAttribute("style")).toContain("14rem");
	expect(screen.getByRole("columnheader", { name: "Quantity" }).getAttribute("style")).toContain("8rem");
	expect(screen.getByRole("columnheader", { name: "Delivery Date" }).getAttribute("style")).toContain(
		"10rem",
	);
});

it("fixed lines can be edited but not added or removed", () => {
	render(MLinesTable, {
		props: {
			modelValue: [{ item: "Bolt", qty: "2" }],
			columns: [
				{ key: "item", label: "Item", kind: "readonly" },
				{ key: "qty", label: "Counted", kind: "quantity" },
			],
			fixed: true,
			numbered: false,
			newLine: () => ({ item: "", qty: "" }),
		},
		global,
	});
	expect(screen.getByLabelText("Counted, line 1")).toBeTruthy();
	expect(screen.queryByRole("button", { name: /Remove line/ })).toBeNull();
	expect(screen.queryByRole("button", { name: "Add a line" })).toBeNull();
	expect(screen.queryByText("#")).toBeNull();
});

it("shows custom empty text and row numbering for a master table", () => {
	render(MLinesTable, {
		props: {
			modelValue: [],
			columns: [{ key: "userId", label: "User" }],
			newLine: () => ({ userId: "" }),
			addLabel: "Add Row",
			emptyText: "No Data",
			numberLabel: "No.",
		},
		global,
	});
	expect(screen.getByText("No Data")).toBeTruthy();
	expect(screen.getByRole("columnheader", { name: "No." })).toBeTruthy();
	expect(screen.getByRole("button", { name: "Add Row" })).toBeTruthy();
});

it("the scan panel always offers typing the code", async () => {
	const { emitted } = render(MScanPanel, { props: { typeLabel: "Type the PO number" }, global });
	await fireEvent.update(screen.getByLabelText("Type the PO number"), "PUR-ORD-2026-00001");
	await fireEvent.click(screen.getByRole("button", { name: "Find" }));
	expect(emitted().scan?.[0]).toEqual(["PUR-ORD-2026-00001"]);
});

it("shows a loading table as skeleton rows", () => {
	render(MTable, {
		props: { caption: "Loading", rows: [], loading: true, columns: [{ key: "id", label: "Number" }] },
		global,
	});
	expect(screen.getByRole("table").getAttribute("aria-busy")).toBe("true");
});

it("shows the document chain with the next steps not created yet", () => {
	render(MDocumentChain, {
		props: {
			nodes: [
				{ job: "Order", number: "PO-1", state: "current" },
				{ job: "Receipt", state: "next" },
			],
		},
		global,
	});
	expect(screen.getByText("Not created yet")).toBeTruthy();
	expect(screen.getByText("PO-1").closest("[aria-current]")).toBeTruthy();
});

it("lists timeline steps in order", () => {
	render(MTimeline, {
		props: {
			label: "Approval",
			steps: [
				{ state: "done", text: "Raised" },
				{ state: "waiting", text: "Waiting on Claire" },
			],
		},
	});
	expect(screen.getAllByRole("listitem").map((li) => li.textContent?.trim())).toEqual([
		expect.stringContaining("Raised"),
		expect.stringContaining("Waiting on Claire"),
	]);
});

it("says a screen is not available yet without calling the API", () => {
	const fetchSpy = vi.fn();
	vi.stubGlobal("fetch", fetchSpy);
	render(MStateView, { props: { state: "unavailable", unavailableWhat: "The approvals inbox" } });
	expect(screen.getAllByText(/not available yet/i).length).toBeGreaterThan(0);
	expect(fetchSpy).not.toHaveBeenCalled();
	vi.unstubAllGlobals();
});

it("shows the New request scrim and restores scrolling when either close control is used", async () => {
	document.body.style.overflow = "";
	const open = ref(true);
	render(
		defineComponent({
			setup: () => () =>
				h(MNewRequestPanel, {
					open: open.value,
					"onUpdate:open": (value: boolean) => (open.value = value),
				}),
		}),
		{ global },
	);
	await waitFor(() => expect(document.body.style.overflow).toBe("hidden"));
	const backdrop = screen.getByRole("button", { name: "Close new request" });
	expect(backdrop.className).toContain("bg-scrim");
	expect(screen.getByRole("heading", { name: "New request" })).toBeTruthy();

	await fireEvent.click(backdrop);
	await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	expect(document.body.style.overflow).toBe("");

	open.value = true;
	await screen.findByRole("dialog");
	await fireEvent.click(screen.getAllByRole("button", { name: /^Close$/ }).at(-1)!);
	await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
	expect(document.body.style.overflow).toBe("");
});

describe("MLinkField", () => {
	const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
	const json = (body: unknown) =>
		new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
	let fetchMock: ReturnType<typeof vi.fn>;
	beforeEach(() => {
		Element.prototype.scrollIntoView = () => {};
		setSession({ accessToken: "tok", refreshToken: "ref" });
		fetchMock = vi.fn(async (url: string) => {
			const params = new URL(url).searchParams;
			if (params.get("ids")) return json([{ id: ID(1), name: "Lakeshore Building Supply" }]);
			return json([
				{ id: ID(1), name: "Lakeshore Building Supply" },
				{ id: ID(2), name: "Great Lakes Fasteners" },
			]);
		});
		vi.stubGlobal("fetch", fetchMock);
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		clearSession();
	});

	it("shows the saved row's name and searches on the server", async () => {
		const { emitted } = render(MLinkField, { props: { doctype: "Supplier", modelValue: ID(1) } });
		await waitFor(() =>
			expect((screen.getByRole("combobox") as HTMLInputElement).value).toBe("Lakeshore Building Supply"),
		);
		await fireEvent.focus(screen.getByRole("combobox"));
		await waitFor(() => expect(screen.getByRole("option", { name: "Great Lakes Fasteners" })).toBeTruthy());
		await fireEvent.click(screen.getByRole("option", { name: "Great Lakes Fasteners" }));
		expect(emitted()["update:modelValue"]?.at(-1)).toEqual([ID(2)]);
	});
});

it("gives table rows the pointer only when a row click opens something", () => {
	const props = { caption: "Rows", rows: [{ id: "A-1" }], columns: [{ key: "id", label: "Number" }] };
	const plain = render(MTable, { props, global });
	expect(screen.getByRole("cell", { name: "A-1" }).closest("tr")?.className).not.toContain("cursor-pointer");
	plain.unmount();
	render(MTable, { props: { ...props, onRowClick: () => {} }, global });
	expect(screen.getByRole("cell", { name: "A-1" }).closest("tr")?.className).toContain("cursor-pointer");
});

it("groups amounts and quantities with commas while typing and keeps the plain number", async () => {
	const { emitted } = render(MInput, { props: { kind: "quantity", modelValue: "" } });
	const input = screen.getByRole("textbox") as HTMLInputElement;
	await fireEvent.update(input, "1234567.5");
	expect(emitted()["update:modelValue"]?.at(-1)).toEqual(["1234567.5"]);
	await fireEvent.update(input, "1,234,5678");
	expect(emitted()["update:modelValue"]?.at(-1)).toEqual(["12345678"]);
});

it("shows a number column with thousands commas", () => {
	render(MTable, {
		props: {
			caption: "Totals",
			rows: [{ id: "A", total: "132147782.24" }],
			columns: [{ key: "total", label: "Total", kind: "number" }],
		},
		global,
	});
	expect(screen.getByRole("cell", { name: "132,147,782.24" })).toBeTruthy();
});
