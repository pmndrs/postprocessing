import test from "ava";
import { PerspectiveCamera } from "three";
import { BoxBlurMaterial } from "postprocessing";

test("can be created", t => {

	t.truthy(new BoxBlurMaterial());

});

test("disables bilateral filtering by default", t => {

	const object = new BoxBlurMaterial();
	t.false(object.bilateral);
	t.is(object.defines.BILATERAL, undefined);
	object.dispose();

});

test("can enable bilateral filtering", t => {

	const object = new BoxBlurMaterial({ bilateral: true });
	t.true(object.bilateral);
	object.dispose();

});

test("can disable bilateral filtering", t => {

	const object = new BoxBlurMaterial();
	object.bilateral = true;
	object.bilateral = false;
	t.false(object.bilateral);
	t.is(object.defines.BILATERAL, undefined);
	object.dispose();

});

test("converts the world distance threshold as a length", t => {

	const object = new BoxBlurMaterial({ bilateral: true });
	object.copyCameraSettings(new PerspectiveCamera(50, 1, 1, 9));
	object.worldDistanceThreshold = 0.5;
	t.is(Number(object.defines.DISTANCE_THRESHOLD), 0.0625);
	t.is(object.worldDistanceThreshold, 0.5);
	object.dispose();

});
