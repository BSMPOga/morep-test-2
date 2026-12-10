// Screenshot app routes signed in as the local seed user.
// usage: node scripts/shot.mjs <outDir> <width> <height> <path>[@Button name+ctrlk] ...
// env: WEB (default http://localhost:5173), API (default http://localhost:3000), PERSONA, FLAGS, SCALE, FULL,
//      PW_CHROMIUM_PATH, MOREP_EMAIL / MOREP_PASSWORD (default: the local seed login)
import { chromium } from "@playwright/test";
(async () => {
	const [out, w, h, ...paths] = process.argv.slice(2);
	const WEB = process.env.WEB || "http://localhost:5173";
	const API = process.env.API || "http://localhost:3000";
	const res = await fetch(`${API}/auth/login`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({
			email: process.env.MOREP_EMAIL || "tec@usemorney.com",
			password: process.env.MOREP_PASSWORD || "great@kali",
		}),
	});
	const tokens = await res.json();
	const browser = await chromium.launch(
		process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
	);
	const ctx = await browser.newContext({
		viewport: { width: +w, height: +h },
		deviceScaleFactor: +(process.env.SCALE || 1),
	});
	await ctx.addInitScript(
		([t, p, f]) => {
			localStorage.setItem("morep.session", JSON.stringify(t));
			if (p) localStorage.setItem("morep.persona", p);
			else localStorage.removeItem("morep.persona");
			localStorage.setItem("morep.flags", JSON.stringify(f ? f.split(",") : []));
		},
		[tokens, process.env.PERSONA || "", process.env.FLAGS || ""],
	);
	const page = await ctx.newPage();
	const errors = [];
	page.on("pageerror", (e) => errors.push(String(e)));
	page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
	for (const p of paths) {
		const [path, action] = p.split("@");
		await page.goto(WEB + path, { waitUntil: "networkidle" });
		await page.waitForTimeout(400);
		for (const step of action ? action.split("+") : []) {
			if (step === "ctrlk") await page.keyboard.press("Control+k");
			else await page.getByRole("button", { name: step }).first().click();
			await page.waitForTimeout(300);
		}
		const name =
			(path.replace(/\W+/g, "_") + (action ? "_" + action.replace(/\W+/g, "_") : "")).replace(/^_/, "") ||
			"root";
		await page.screenshot({ path: `${out}/${name}-${w}.png`, fullPage: !!process.env.FULL });
		console.log(`${out}/${name}-${w}.png`);
	}
	console.log(errors.length ? "ERRORS:\n" + [...new Set(errors)].join("\n") : "no console errors");
	await browser.close();
})();
