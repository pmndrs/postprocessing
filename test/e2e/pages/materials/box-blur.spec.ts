import { expect, test } from "@playwright/test";

test("renders box blur and applies bilateral thresholds across depth encodings", async({ page }) => {

	await page.goto("materials/box-blur.html");

	const output = page.locator("#pixels");
	await expect(output).not.toBeEmpty();
	const pixels: unknown = JSON.parse(await output.innerText());

	const box = [153, 0, 102, 255];
	const red = [255, 0, 0, 255];

	expect(pixels).toEqual({
		box,
		oneTap: red,
		defaultBilateral: red,
		wideOrthographic: box,
		packedDepth: red,
		flatDepth: box,
		widePerspective: [170, 0, 85, 255],
		narrowPerspective: red,
		reversed: red,
		logarithmic: red,
		packedLogarithmic: red,
		orthographicWithLogEnabled: red
	});

});
