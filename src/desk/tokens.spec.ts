import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { cssVariables } from "../../node_modules/frappe-ui/tailwind/tokens.js";

const src = join(__dirname, "..");
const tokensCss = readFileSync(join(src, "styles/tokens.css"), "utf8");
const declared = new Map(
	[...tokensCss.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()]),
);

// The Figma variables, text sizes and effect (page 02 Foundations, read on 2026-12-10). tokens.css must match them.
const FIGMA = {
	"color-surface-100": "#f5f8fc",
	"color-surface-0": "#ffffff",
	"color-ink": "#1a2233",
	"color-muted": "#556275",
	"color-line": "#dbe3ee",
	"color-line-strong": "#8592a6",
	"color-brand": "#0052a4",
	"color-brand-strong": "#003f80",
	"color-brand-tint": "#e6f0fb",
	"color-navy": "#012e70",
	"color-success": "#1e7b45",
	"color-warning": "#c97a12",
	"color-warning-strong": "#8a5300",
	"color-warning-line": "#f0d3a8",
	"color-danger": "#b3261e",
	"color-danger-tint": "#fdeceb",
	"color-danger-line": "#f2c4bf",
	"color-success-tint": "#e4f3ea",
	"color-warning-tint": "#fdf3e3",
	"space-1": "4px",
	"space-2": "8px",
	"space-4": "16px",
	"space-8": "32px",
	"radius-sm": "6px",
	"radius-md": "10px",
	"radius-lg": "16px",
	"size-control": "40px",
	"size-list-row": "36px",
	"size-table-row": "44px",
	"size-touch": "48px",
	"shadow-overlay": "0 8px 24px 0 rgb(1 46 112 / 0.16)",
};

it("declares every Figma token with the Figma value", () => {
	for (const [name, value] of Object.entries(FIGMA)) expect(declared.get(name), name).toBe(value);
});

it("uses Poppins and never Inter (D-03)", () => {
	expect(declared.get("font-sans")).toMatch(/^"Poppins"/);
	const files = (readdirSync(src, { recursive: true }) as string[]).filter((f) => /\.(vue|ts|css)$/.test(f));
	const inter = files.filter(
		(f) => !f.endsWith(".spec.ts") && /\bInter(Var)?\b/.test(readFileSync(join(src, f), "utf8")),
	);
	expect(inter).toEqual([]);
});

// A colour class naming a token that neither Morep nor frappe-ui defines generates no CSS, so the element keeps the
// browser's default. Morep tokens: surface-0/100, ink, muted, line(-strong), brand(-strong/-tint), navy, success,
// warning, danger (and their tints). Legacy frappe-ui tokens (surface-gray-*, ink-gray-*, outline-*) stay valid for
// the classic desk.
const MOREP = new Set(["surface-0", "surface-100", "ink"]);
it("uses only colour tokens Morep or frappe-ui defines", () => {
	const vars = new Set([...Object.keys(cssVariables.light), ...Object.keys(cssVariables.dark)]);
	const unknown = new Set<string>();
	for (const file of readdirSync(src, { recursive: true }) as string[]) {
		if (!/\.(vue|ts)$/.test(file)) continue;
		const source = readFileSync(join(src, file), "utf8");
		for (const [, token] of source.matchAll(
			/\b(?:bg|text|border(?:-[lrtbxy])?|ring|divide|placeholder)-((?:surface|ink|outline)(?:-[a-z0-9-]+)?)\b/g,
		)) {
			if (!MOREP.has(token) && !vars.has(`--${token}`)) unknown.add(`${file}: ${token}`);
		}
	}
	expect([...unknown]).toEqual([]);
});

// Rule 2: Morep components, layouts and screens never hard-code a colour or an arbitrary pixel value.
it("has no hard-coded colours or pixel values in the Morep layer", () => {
	const roots = ["components/morep", "layouts", "screens"];
	const offenders: string[] = [];
	for (const root of roots) {
		const files = readdirSync(join(src, root), { recursive: true }) as string[];
		for (const file of files.filter(
			(f) => /\.(vue|ts)$/.test(f) && !f.endsWith(".spec.ts") && !f.endsWith("icons.ts"),
		)) {
			const source = readFileSync(join(src, root, file), "utf8");
			if (/#[0-9a-fA-F]{3,8}\b(?![\w-])/.test(source.replace(/href="#[^"]*"/g, "")))
				offenders.push(`${root}/${file}: hex colour`);
			if (/\[[0-9.]+px\]/.test(source)) offenders.push(`${root}/${file}: arbitrary px class`);
		}
	}
	expect(offenders).toEqual([]);
});
