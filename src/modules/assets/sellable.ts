import { getMaster } from "../masters/masters.api";

// An asset can be sold only when its item is a sales item (a sales invoice refuses any other); scrapping always works.
export async function assetSellable(itemId: unknown): Promise<boolean> {
	if (!itemId) return false;
	const item = await getMaster("Item", String(itemId));
	return item.isSalesItem !== false && !item.disabled;
}
