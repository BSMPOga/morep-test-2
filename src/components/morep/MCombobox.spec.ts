import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/vue";
import { defineComponent, h, ref } from "vue";
import MCombobox from "./MCombobox.vue";
import MSelect from "./MSelect.vue";

afterEach(cleanup);

const options = [
	{ id: "3f9c1a52-1111-4a3b-9c1d-000000000001", name: "Cement 40kg" },
	{ id: "3f9c1a52-1111-4a3b-9c1d-000000000002", name: "Sand" },
];
const Host = defineComponent(() => {
	const value = ref("");
	const query = ref("");
	const open = ref(false);
	return () =>
		h("div", [
			h(MCombobox, {
				id: "pick",
				options,
				modelValue: value.value,
				"onUpdate:modelValue": (v: string) => (value.value = v),
				query: query.value,
				"onUpdate:query": (v: string) => (query.value = v),
				open: open.value,
				"onUpdate:open": (v: boolean) => (open.value = v),
				displayName: options.find((o) => o.id === value.value)?.name,
			}),
			h("output", { "data-testid": "value" }, value.value),
		]);
});

it("shows the picked option's name, never its id, and can be cleared", async () => {
	render(Host);
	const input = screen.getByRole("combobox") as HTMLInputElement;
	await fireEvent.focus(input);
	await fireEvent.click(await screen.findByRole("option", { name: "Sand" }));
	expect(screen.getByTestId("value").textContent).toBe(options[1]!.id);
	expect(input.value).toBe("Sand");
	await fireEvent.blur(input);
	expect(input.value).toBe("Sand");
	await fireEvent.click(screen.getByRole("button", { name: "Clear" }));
	expect(screen.getByTestId("value").textContent).toBe("");
	expect(input.value).toBe("");
});

it("an optional select can go back to blank; a required one cannot", () => {
	const props = { options: [{ value: "A", label: "A" }], placeholder: "Choose" };
	render(MSelect, { props });
	expect((screen.getByRole("option", { name: "Choose" }) as HTMLOptionElement).disabled).toBe(false);
	cleanup();
	render(MSelect, { props: { ...props, required: true } });
	expect((screen.getByRole("option", { name: "Choose" }) as HTMLOptionElement).disabled).toBe(true);
});
