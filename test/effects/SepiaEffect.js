import test from "ava";
import { SepiaEffect } from "postprocessing";

test("can be created and destroyed", t => {

	const object = new SepiaEffect();
	object.dispose();

	t.pass();

});

test("applies the intensity option", t => {

	t.is(new SepiaEffect().intensity, 1.0);
	t.is(new SepiaEffect({ intensity: 0.5 }).intensity, 0.5);
	t.is(new SepiaEffect({ intensity: 0.5 }).blendMode.opacity.value, 0.5);

});
