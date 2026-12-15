import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [vue()],
	test: {
		environment: "jsdom",
		include: ["src/**/*.spec.ts"],
		// Tests never call a real API; they still need a base URL so the client can build request URLs.
		env: { VITE_API_BASE_URL: "http://localhost:3000" },
		// Component tests render the 250-country list; with parallel agents on one machine 5 s is far too tight.
		testTimeout: 60000,
		// frappe-ui uses extensionless imports, which Node cannot resolve. Vite must process it.
		server: { deps: { inline: [/frappe-ui/] } },
	},
});
