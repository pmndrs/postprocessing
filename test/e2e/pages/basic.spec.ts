import { expect, test } from "@playwright/test";

test("renders the canvas", async({ page }) => {

	await page.goto("/basic.html");
	await expect(page.locator("#canvas[data-ready=true]")).toHaveScreenshot();

});
