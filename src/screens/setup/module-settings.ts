// The single-record settings pages of the ERPNext modules Morep keeps, by area (SET.4.2).
export interface SettingsArea extends Record<string, unknown> {
	area: string;
	settings: string[];
	owner: string;
}

export const SETTINGS_AREAS: SettingsArea[] = [
	{
		area: "Finance",
		settings: [
			"Accounts Settings",
			"Payment Reconciliation defaults",
			"Currency Exchange Settings",
			"Plaid Settings",
			"Bank Statement Import defaults",
			"Period Closing defaults",
			"Cost Center Allocation defaults",
			"Process Deferred Accounting defaults",
		],
		owner: "Claire",
	},
	{
		area: "Buying and stock",
		settings: [
			"Buying Settings",
			"Stock Settings",
			"Inventory Dimension defaults",
			"Delivery Settings",
			"Quality Inspection defaults",
			"Stock Reposting Settings",
			"Item Variant Settings",
			"Subcontracting Settings",
		],
		owner: "Jordan, Sophie",
	},
	{
		area: "Sales and CRM",
		settings: ["Selling Settings", "CRM Settings", "Support Settings", "POS Settings"],
		owner: "Grace",
	},
	{
		area: "Production and projects",
		settings: [
			"Manufacturing Settings",
			"Projects Settings",
			"Asset settings in Accounts Settings",
			"Production Plan defaults",
			"Job Card defaults",
		],
		owner: "Priya, Olivia",
	},
	{
		area: "System",
		settings: [
			"Global Defaults",
			"System Settings",
			"E-mail",
			"Website",
			"Video Settings",
			"Bulk Transaction Log",
		],
		owner: "Marc",
	},
];

export const settingsCount = () => SETTINGS_AREAS.reduce((sum, area) => sum + area.settings.length, 0);
