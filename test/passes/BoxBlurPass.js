import test from "ava";
import { HalfFloatType } from "three";
import { BoxBlurPass } from "postprocessing";

test("can be created and destroyed", t => {

	const object = new BoxBlurPass();
	object.dispose();

	t.pass();

});

test("can be initialized with a high precision frame buffer type", t => {

	const object = new BoxBlurPass();
	t.notThrows(() => object.initialize(null, false, HalfFloatType));
	t.is(object.blurMaterial.defines.FRAMEBUFFER_PRECISION_HIGH, "1");
	t.is(object.copyMaterial.defines.FRAMEBUFFER_PRECISION_HIGH, "1");
	object.dispose();

});
