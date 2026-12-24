import { expect, test } from "@playwright/test";

test("renders the canvas", async({ page }) => {

	await page.goto("./");

	await page.evaluate(async(url) => {

		await import(url);

	}, "./dist/basic.js");

	await expect(page.locator("#canvas")).toHaveScreenshot();

});
