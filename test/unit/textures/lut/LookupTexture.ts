import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LookupTexture } from "postprocessing";

describe("LookupTexture", () => {

	it("can be instantiated", () => {

		assert.doesNotThrow(() => new LookupTexture(null, 1));

	});

	it("preserves off-grid colors and clamps out-of-range colors when applying a neutral LUT", () => {

		const lut = LookupTexture.createNeutral(4);
		const data = lut.image.data;
		assert.ok(data !== null);

		data.set([0.4, 0.6, 0.4], 0);
		data.set([1.5, -0.5, 0.4], 4);

		lut.applyLUT(LookupTexture.createNeutral(4));

		assert.deepEqual(data.slice(0, 3), new Float32Array([0.4, 0.6, 0.4]));
		assert.deepEqual(data.slice(4, 7), new Float32Array([1, 0, 0.4]));

	});

	it("applies trilinear weights to RGB and preserves alpha", () => {

		const lut = LookupTexture.createNeutral(2);
		const data = lut.image.data;
		assert.ok(data !== null);

		data.set([0.25, 0.5, 0.75, 0.625]);

		// Grid samples of the functions r * g, g * b and r * g * b.
		const grade = new LookupTexture(new Float32Array([
			0, 0, 0, 1, 0, 0, 0, 1,
			0, 0, 0, 1, 1, 0, 0, 1,
			0, 0, 0, 1, 0, 0, 0, 1,
			0, 1, 0, 1, 1, 1, 1, 1
		]), 2);

		lut.applyLUT(grade);

		assert.deepEqual(data.slice(0, 4), new Float32Array([0.125, 0.375, 0.09375, 0.625]));

	});

	it("samples the original colors when applying a LUT to itself", () => {

		const lut = LookupTexture.createNeutral(2);
		const data = lut.image.data;
		assert.ok(data !== null);

		data.set([0.25, 0.5, 0.75], 0);
		data.set([0.5, 0.25, 0.125], 4);

		const separate = new LookupTexture(data.slice(), 2);
		separate.applyLUT(lut);
		lut.applyLUT(lut);

		assert.deepEqual(data, separate.image.data);

	});

});
