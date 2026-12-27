import test from "ava";
import { PerspectiveCamera } from "three";
import { DepthOfFieldEffect } from "postprocessing";

test("can be created and destroyed", t => {

	const object = new DepthOfFieldEffect(new PerspectiveCamera());
	object.dispose();

	t.pass();

});

test("applies resolution changes to the blur pass", t => {

	const object = new DepthOfFieldEffect(new PerspectiveCamera(), { resolutionScale: 0.5 });
	object.setSize(100, 50);
	t.is(object.blurPass.renderTargetA.width, 50);

	object.resolution.scale = 1.0;
	t.is(object.blurPass.renderTargetA.width, 100);
	t.is(object.blurPass.renderTargetA.height, 50);
	object.dispose();

});
