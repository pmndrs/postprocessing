import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BoxBlurMaterial } from "postprocessing";
import { PerspectiveCamera } from "three";

describe("BoxBlurMaterial", () => {

	it("can be instantiated", () => {

		assert.doesNotThrow(() => new BoxBlurMaterial());

	});

	it("disables bilateral filtering by default and lets callers toggle it", () => {

		const material = new BoxBlurMaterial();
		assert.equal(material.bilateral, false);

		material.bilateral = true;
		assert.equal(material.bilateral, true);

		material.bilateral = false;
		assert.equal(material.bilateral, false);
		assert.equal(material.defines.BILATERAL, undefined);

		material.dispose();

	});

	it("defaults to 0.1 world units regardless of the camera depth range", () => {

		const material = new BoxBlurMaterial();
		const camera = new PerspectiveCamera(50, 1, 1, 9);
		assert.equal(material.worldDistanceThreshold, 0.1);
		material.copyCameraSettings(camera);
		assert.equal(material.uniforms.distanceThreshold.value, 0.1);

		camera.far = 17;
		camera.updateProjectionMatrix();
		material.copyCameraSettings(camera);
		assert.equal(material.worldDistanceThreshold, 0.1);

		material.dispose();

	});

	it("keeps an explicit threshold in world units without recompiling", () => {

		const material = new BoxBlurMaterial();
		const camera = new PerspectiveCamera(50, 1, 1, 9);

		material.copyCameraSettings(camera);
		const version = material.version;
		material.worldDistanceThreshold = 10;
		assert.equal(material.uniforms.distanceThreshold.value, 10);
		assert.equal(material.version, version);

		camera.far = 17;
		camera.updateProjectionMatrix();
		material.copyCameraSettings(camera);
		assert.equal(material.worldDistanceThreshold, 10);
		assert.equal(material.version, version);

		material.worldDistanceThreshold = -1;
		assert.equal(material.worldDistanceThreshold, 0);
		assert.equal(material.uniforms.distanceThreshold.value, 0);

		material.dispose();

	});

	it("preserves the requested threshold on clone", () => {

		const material = new BoxBlurMaterial();
		material.worldDistanceThreshold = 10;
		material.copyCameraSettings(new PerspectiveCamera(50, 1, 1, 9));

		const clone = material.clone();
		clone.copyCameraSettings(new PerspectiveCamera(50, 1, 1, 17));
		assert.equal(clone.worldDistanceThreshold, 10);
		clone.worldDistanceThreshold = 0.5;
		assert.equal(material.worldDistanceThreshold, 10);

		clone.dispose();
		material.dispose();

	});

});
