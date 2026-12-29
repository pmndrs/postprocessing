import test from "ava";
import { LookupTexture3D, TetrahedralUpscaler } from "postprocessing";
import { SRGBColorSpace } from "three";

test("can be created", t => {

	t.truthy(new LookupTexture3D());

});

test("can create neutral data", t => {

	const expectedData = new Float32Array([
		0, 0, 0, 1, 1, 0, 0, 1,
		0, 1, 0, 1, 1, 1, 0, 1,
		0, 0, 1, 1, 1, 0, 1, 1,
		0, 1, 1, 1, 1, 1, 1, 1
	]);

	const result = LookupTexture3D.createNeutral(2);
	t.deepEqual(result.image.data, expectedData);

});

test("preserves the color space when converting to a data texture", t => {

	const lut = LookupTexture3D.createNeutral(2).convertToUint8();
	lut.colorSpace = SRGBColorSpace;

	const texture = lut.toDataTexture();
	t.is(texture.colorSpace, SRGBColorSpace);
	t.is(lut.colorSpace, SRGBColorSpace);

});

test.serial("preserves the color space when copying a data texture", t => {

	if(typeof Image === "undefined") {

		globalThis.Image = class {};
		t.teardown(() => { delete globalThis.Image; });

	}

	const texture = LookupTexture3D.createNeutral(2).convertToUint8().toDataTexture();
	texture.colorSpace = SRGBColorSpace;

	const lut = LookupTexture3D.from(texture);
	t.is(lut.colorSpace, SRGBColorSpace);
	t.is(texture.colorSpace, SRGBColorSpace);

});

test.serial("preserves the color space when scaling up a LUT", async t => {

	const originalWorker = globalThis.Worker;
	t.teardown(() => { globalThis.Worker = originalWorker; });

	globalThis.Worker = class extends EventTarget {

		postMessage({ data, size }) {

			const result = TetrahedralUpscaler.expand(data, size);
			this.dispatchEvent(new MessageEvent("message", { data: result }));

		}

	};

	const lut = LookupTexture3D.createNeutral(2).convertLinearToSRGB();
	const result = await lut.scaleUp(4, false);

	t.is(result.colorSpace, SRGBColorSpace);
	t.is(lut.colorSpace, SRGBColorSpace);

});

test("preserves the input domain when cloning a LUT", t => {

	const lut = LookupTexture3D.createNeutral(2);
	lut.domainMin.set(-1, -2, -3);
	lut.domainMax.set(2, 3, 4);

	const result = lut.clone();
	t.deepEqual(result.domainMin.toArray(), [-1, -2, -3]);
	t.deepEqual(result.domainMax.toArray(), [2, 3, 4]);
	t.not(result.domainMin, lut.domainMin);

});

test.serial("preserves the input domain when scaling up a LUT", async t => {

	const originalWorker = globalThis.Worker;
	t.teardown(() => { globalThis.Worker = originalWorker; });

	globalThis.Worker = class extends EventTarget {

		postMessage({ data, size }) {

			const result = TetrahedralUpscaler.expand(data, size);
			this.dispatchEvent(new MessageEvent("message", { data: result }));

		}

	};

	const lut = LookupTexture3D.createNeutral(2);
	lut.domainMax.set(2, 3, 4);

	const result = await lut.scaleUp(4, false);
	t.deepEqual(result.domainMin.toArray(), [0, 0, 0]);
	t.deepEqual(result.domainMax.toArray(), [2, 3, 4]);

});

test("uses the nearest color when applying a LUT", t => {

	const lut = LookupTexture3D.createNeutral(4);
	const data = lut.image.data;

	// Not on the grid: 0.4 is closest to 1/3, 0.6 to 2/3.
	data.set([0.4, 0.6, 0.4], 0);

	// Out of range.
	data.set([1.5, -0.5, 1.0], 4);

	lut.applyLUT(LookupTexture3D.createNeutral(4));

	t.deepEqual(data.slice(0, 3), new Float32Array([1 / 3, 2 / 3, 1 / 3]));
	t.deepEqual(data.slice(4, 7), new Float32Array([1, 0, 1]));

});
