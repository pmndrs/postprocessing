import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LookupTexture, type LUTDomainBounds } from "postprocessing";
import { Data3DTexture, SRGBColorSpace, UnsignedByteType } from "three";

describe("LookupTexture", () => {

	it("can be instantiated", () => {

		assert.doesNotThrow(() => new LookupTexture(null, 1));

	});

	it("preserves color space when flattening and recreating a LUT", () => {

		const lut = LookupTexture.createNeutral(2).convertLinearToSRGB().convertToUint8();
		const texture = lut.toDataTexture();

		assert.equal(texture.colorSpace, SRGBColorSpace);
		assert.equal(lut.colorSpace, SRGBColorSpace);

		const result = LookupTexture.from(texture);

		assert.equal(result.colorSpace, SRGBColorSpace);
		assert.equal(texture.colorSpace, SRGBColorSpace);

	});

	it("clamps out-of-range values and rounds in-range values when converting to bytes", () => {

		const lut = new LookupTexture(new Float32Array([-0.5, 1.5, 0.5, 1]), 1);

		assert.equal(lut.convertToUint8(), lut);
		assert.equal(lut.type, UnsignedByteType);
		assert.deepEqual(lut.image.data, new Uint8Array([0, 255, 128, 255]));

	});

	it("clones the input domain and pixel data", () => {

		const lut = LookupTexture.createNeutral(2);
		const { domainMin, domainMax } = lut.userData as LUTDomainBounds;
		domainMin.set(-1, -2, -3);
		domainMax.set(2, 3, 4);

		const result = lut.clone();
		const bounds = result.userData as LUTDomainBounds;

		assert.deepEqual(bounds.domainMin.toArray(), [-1, -2, -3]);
		assert.deepEqual(bounds.domainMax.toArray(), [2, 3, 4]);
		assert.notStrictEqual(bounds.domainMin, domainMin);
		assert.notStrictEqual(bounds.domainMax, domainMax);
		assert.deepEqual(result.image.data, lut.image.data);
		assert.notStrictEqual(result.image.data, lut.image.data);

	});

	it("can clone a LUT without pixel data", () => {

		const result = new LookupTexture(null, 2).clone();

		assert.equal(result.image.data, null);
		assert.equal(result.image.width, 2);

	});

	it("preserves the input domain as independent vectors when copying a LUT", () => {

		const lut = LookupTexture.createNeutral(2);
		const { domainMin, domainMax } = lut.userData as LUTDomainBounds;
		domainMin.set(-1, -2, -3);
		domainMax.set(2, 3, 4);

		const result = new LookupTexture(null, 2).copy(lut);
		const bounds = result.userData as LUTDomainBounds;

		assert.deepEqual(bounds.domainMin.toArray(), [-1, -2, -3]);
		assert.deepEqual(bounds.domainMax.toArray(), [2, 3, 4]);
		assert.notStrictEqual(bounds.domainMin, domainMin);
		assert.notStrictEqual(bounds.domainMax, domainMax);

	});

	it("uses the default input domain when copying a texture without bounds", () => {

		const result = new LookupTexture(null, 2).copy(new Data3DTexture());
		const bounds = result.userData as LUTDomainBounds;

		assert.deepEqual(bounds.domainMin.toArray(), [0, 0, 0]);
		assert.deepEqual(bounds.domainMax.toArray(), [1, 1, 1]);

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
