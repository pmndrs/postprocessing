import { expect, test } from "@playwright/test";

test("reconstructs normals on both sides of a depth discontinuity", async({ page }) => {

	await page.goto("passes/normal-reconstruction.html");

	const output = page.locator("#pixels");
	await expect(output).not.toBeEmpty();
	const pixels = (await output.innerText()).split(",").map(Number);

	const diagonal = 0.5 + 0.5 * Math.SQRT1_2;
	expect(pixels[0]).toBeCloseTo(diagonal, 2);
	expect(pixels[1]).toBeCloseTo(0.5, 2);
	expect(pixels[2]).toBeCloseTo(diagonal, 2);
	expect(pixels[4]).toBeCloseTo(0.5, 2);
	expect(pixels[5]).toBeCloseTo(0.5, 2);
	expect(pixels[6]).toBeCloseTo(1, 2);

});
