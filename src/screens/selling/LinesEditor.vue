<script setup lang="ts">
import MButton from "../../components/morep/MButton.vue";
import MField from "../../components/morep/MField.vue";
import MInput from "../../components/morep/MInput.vue";
import MLinkField from "../../components/morep/MLinkField.vue";

// Editable item lines of a selling document: item, quantity, rate. What the API works out (price list rate,
// discounts from pricing rules, amounts) is shown after saving, in the lines table of the saved document.
export interface EditLine {
	itemId: string;
	qty: string;
	rate: string;
	// Set when the line comes from a quotation row, so the quotation shows as ordered.
	quotationItemId?: string;
}
defineProps<{ errorFor: (index: number, field: string) => string | undefined; currency?: string }>();
const lines = defineModel<EditLine[]>({ required: true });
const add = () => lines.value.push({ itemId: "", qty: "1", rate: "" });
const remove = (i: number) => lines.value.splice(i, 1);
</script>

<template>
	<div class="flex flex-col gap-4" data-testid="lines-editor">
		<div v-for="(line, i) in lines" :key="i" class="grid grid-cols-12 items-start gap-2">
			<div class="col-span-6">
				<MField required v-slot="f" :label="`Item ${i + 1}`" :error="errorFor(i, 'itemId')">
					<MLinkField
						v-model="line.itemId"
						doctype="Item"
						:pick="(o) => !o.disabled"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</div>
			<div class="col-span-2">
				<MField required v-slot="f" :label="`Qty ${i + 1}`" :error="errorFor(i, 'qty')">
					<MInput
						v-model="line.qty"
						kind="quantity"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</div>
			<div class="col-span-3">
				<MField v-slot="f" :label="`Rate per unit ${i + 1}`" :error="errorFor(i, 'rate')">
					<MInput
						v-model="line.rate"
						kind="amount"
						:currency="currency"
						placeholder="Price list"
						:id="f.id"
						:described-by="f.describedBy"
						:invalid="f.invalid"
					/>
				</MField>
			</div>
			<div class="col-span-1 pt-8">
				<MButton variant="tertiary" icon="close" aria-label="Remove line" @click="remove(i)" />
			</div>
		</div>
		<div><MButton variant="tertiary" icon="plus" @click="add">Add a line</MButton></div>
	</div>
</template>
