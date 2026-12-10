import { expect, it } from "vitest";
import { ApiError } from "../api/client";
import { STANDARD_STATES, toFailure, useAction, useLoad } from "./states";

it("lists the nine standard states of the design", () => expect(STANDARD_STATES).toHaveLength(9));

it("maps API answers onto screen states", () => {
	expect(toFailure(new ApiError(422, "x", [{ field: "qty", message: "Enter more than 0." }])).state).toBe(
		"validation",
	);
	expect(toFailure(new ApiError(400, "Supplier on hold")).message).toBe("Supplier on hold");
	expect(toFailure(new ApiError(400, "x")).state).toBe("blocked");
	expect(toFailure(new ApiError(403, "x")).state).toBe("denied");
	expect(toFailure(new ApiError(500, "x")).reference).toMatch(/^MRP-[0-9A-Z]+$/);
});

it("loads into default or empty, and keeps field errors of a failed action by field", async () => {
	const list = useLoad(
		async () => [] as number[],
		(rows) => rows.length === 0,
	);
	expect(list.state.value).toBe("default");
	await list.reload();
	expect(list.state.value).toBe("empty");

	const save = useAction(async () => {
		throw new ApiError(422, "x", [{ field: "items.0.qty", message: "Enter more than 0." }]);
	});
	expect(await save.run()).toBeUndefined();
	expect(save.fieldError("qty")).toBe("Enter more than 0.");
});
