import test from "ava";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { ShockWaveEffect } from "postprocessing";

test("can be created and destroyed", t => {

	const object = new ShockWaveEffect(null);
	object.dispose();

	t.pass();

});

test("uses the world position of a nested camera", t => {

	const camera = new PerspectiveCamera();
	const rig = new Group();
	rig.position.set(0, 0, 100);
	rig.add(camera);
	rig.updateMatrixWorld(true);

	// The shock wave is in front of the camera, but behind the camera's local position.
	const effect = new ShockWaveEffect(camera, new Vector3(0, 0, 90));
	effect.explode();
	effect.update(null, null, 0.01);

	t.true(effect.uniforms.get("active").value);
	t.is(effect.uniforms.get("cameraDistance").value, 10);

	// The shock wave is in front of both positions.
	effect.position.set(0, 0, -20);
	effect.update(null, null, 0.01);

	t.true(effect.uniforms.get("active").value);
	t.is(effect.uniforms.get("cameraDistance").value, 120);

	// The shock wave is behind the camera.
	effect.position.set(0, 0, 110);
	effect.update(null, null, 0.01);

	t.false(effect.uniforms.get("active").value);

	effect.dispose();

});
