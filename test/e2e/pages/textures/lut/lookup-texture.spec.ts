import { expect, test } from "@playwright/test";
import type { LUTDomainBounds } from "postprocessing";
import { SRGBColorSpace } from "three";

test("preserves color space and copies the input domain when upscaling a LUT", async({ page }) => {

	await page.goto("textures/lut/lookup-texture.html");

	const result = await page.evaluate(async() => {

		const { LookupTexture } = await import("postprocessing");
		const lut = LookupTexture.createNeutral(2).convertLinearToSRGB();
		const { domainMin, domainMax } = lut.userData as LUTDomainBounds;
		domainMin.set(-1, -2, -3);
		domainMax.set(2, 3, 4);

		const upscaled = await lut.scaleUp(4, false);
		const bounds = upscaled.userData as LUTDomainBounds;

		return {
			width: upscaled.image.width,
			colorSpace: upscaled.colorSpace,
			sourceColorSpace: lut.colorSpace,
			domainMin: bounds.domainMin.toArray(),
			domainMax: bounds.domainMax.toArray(),
			independentBounds: bounds.domainMin !== domainMin && bounds.domainMax !== domainMax
		};

	});

	expect(result).toEqual({
		width: 4,
		colorSpace: SRGBColorSpace,
		sourceColorSpace: SRGBColorSpace,
		domainMin: [-1, -2, -3],
		domainMax: [2, 3, 4],
		independentBounds: true
	});

});
