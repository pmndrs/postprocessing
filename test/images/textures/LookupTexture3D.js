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
