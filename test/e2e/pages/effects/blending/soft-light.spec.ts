import { expect, test } from "@playwright/test";

test("soft light preserves neutral gray and brightens with lighter colors", async({ page }) => {

	await page.goto("/effects/blending/soft-light.html");
	const pixel = page.locator("#pixel");
	await expect(pixel).not.toBeEmpty();
	const [red, green, blue] = (await pixel.innerText()).split(",").map(Number);

	expect(red).toBeCloseTo(0.5, 2);
	expect(green).toBeCloseTo(0.603553, 2);
	expect(blue).toBeCloseTo(0.234375, 2);

});
