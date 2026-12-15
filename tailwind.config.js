import frappeUI from "frappe-ui/tailwind";

// Frappe UI's preset gives its primitives their utilities. The Morep theme (Figma page 02) extends it: every value
// is a CSS variable from src/styles/tokens.css, so screens use token classes only (bg-surface-0, text-ink,
// rounded-md, h-control, text-label, shadow-overlay, ...). Tailwind 3 does not merge `content` from a preset.
const v = (name) => `var(--${name})`;

export default {
	presets: [frappeUI],
	content: ["./index.html", "./src/**/*.{vue,ts}", "./node_modules/frappe-ui/src/**/*.{vue,ts}"],
	theme: {
		extend: {
			colors: {
				surface: { 0: v("color-surface-0"), 100: v("color-surface-100") },
				ink: { DEFAULT: v("color-ink") },
				muted: v("color-muted"),
				line: { DEFAULT: v("color-line"), strong: v("color-line-strong") },
				brand: { DEFAULT: v("color-brand"), strong: v("color-brand-strong"), tint: v("color-brand-tint") },
				navy: v("color-navy"),
				scrim: v("color-scrim"),
				success: { DEFAULT: v("color-success"), tint: v("color-success-tint") },
				warning: {
					DEFAULT: v("color-warning"),
					strong: v("color-warning-strong"),
					line: v("color-warning-line"),
					tint: v("color-warning-tint"),
				},
				danger: { DEFAULT: v("color-danger"), line: v("color-danger-line"), tint: v("color-danger-tint") },
			},
			borderRadius: { sm: v("radius-sm"), md: v("radius-md"), lg: v("radius-lg") },
			height: {
				control: v("size-control"),
				"list-row": v("size-list-row"),
				"table-row": v("size-table-row"),
				touch: v("size-touch"),
			},
			minHeight: {
				control: v("size-control"),
				"list-row": v("size-list-row"),
				"table-row": v("size-table-row"),
				touch: v("size-touch"),
			},
			minWidth: { touch: v("size-touch") },
			width: {
				rail: v("size-rail"),
				menu: v("size-menu"),
				side: v("size-side"),
				tab: v("size-tab"),
				search: v("size-search"),
				"search-tablet": v("size-search-tablet"),
				"request-panel": v("size-request-panel"),
				"request-panel-tablet": v("size-request-panel-tablet"),
			},
			maxWidth: { content: v("size-content") },
			inset: { rail: v("size-rail") },
			fontFamily: { sans: v("font-sans") },
			// Text styles: [size, { lineHeight, fontWeight }]
			fontSize: {
				display: ["32px", { lineHeight: "40px", fontWeight: "600" }],
				title: ["24px", { lineHeight: "32px", fontWeight: "600" }],
				heading: ["18px", { lineHeight: "26px", fontWeight: "600" }],
				body: ["16px", { lineHeight: "26px", fontWeight: "400" }],
				label: ["14px", { lineHeight: "20px", fontWeight: "500" }],
				caption: ["13px", { lineHeight: "18px", fontWeight: "400" }],
				code: ["14px", { lineHeight: "20px", fontWeight: "500" }],
				"body-list": ["14px", { lineHeight: "20px", fontWeight: "400" }],
			},
			boxShadow: { overlay: v("shadow-overlay") },
		},
	},
};
