import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3000";

export default defineConfig({
	testDir: "./test/e2e/pages",
	testIgnore: "**/dist/**",
	tsconfig: "./tsconfig.json",
	webServer: {
		command: "python3 -m http.server 3000 --bind 127.0.0.1 --directory test/e2e/pages",
		url: baseURL
	},
	use: {
		browserName: "chromium",
		channel: "chromium",
		baseURL,
		viewport: { width: 400, height: 225 },
		deviceScaleFactor: 1
	},
	expect: {
		toHaveScreenshot: {
			threshold: 0.1,
			maxDiffPixelRatio: 0.001
		}
	}
});
