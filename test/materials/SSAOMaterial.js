import test from "ava";
import { PerspectiveCamera } from "three";
import { SSAOMaterial } from "postprocessing";

test("can be created", t => {

	t.truthy(new SSAOMaterial());

});

test("converts world distance falloff and proximity settings as lengths", t => {

	const object = new SSAOMaterial(new PerspectiveCamera(50, 1, 1, 9));
	object.worldDistanceThreshold = 5;
	object.worldDistanceFalloff = 2;
	object.worldProximityThreshold = 0.5;
	object.worldProximityFalloff = 0.5;

	t.deepEqual(object.uniforms.distanceCutoff.value.toArray(), [0.5, 0.75]);
	t.deepEqual(object.uniforms.proximityCutoff.value.toArray(), [0.0625, 0.125]);

	t.is(object.worldDistanceThreshold, 5);
	t.is(object.worldDistanceFalloff, 2);
	t.is(object.worldProximityThreshold, 0.5);
	t.is(object.worldProximityFalloff, 0.5);
	object.dispose();

});

test("clamps negative world-space cutoffs before applying them", t => {

	const object = new SSAOMaterial(new PerspectiveCamera(50, 1, 1, 9));
	object.distanceThreshold = 0.5;
	object.proximityThreshold = 0.5;
	object.worldDistanceFalloff = -1;
	object.worldProximityFalloff = -1;

	t.deepEqual(object.uniforms.distanceCutoff.value.toArray(), [0.5, 0.5]);
	t.deepEqual(object.uniforms.proximityCutoff.value.toArray(), [0.5, 0.5]);

	object.proximityFalloff = 0.125;
	object.worldProximityThreshold = -1;

	t.deepEqual(object.uniforms.proximityCutoff.value.toArray(), [0, 0.125]);
	object.dispose();

});
