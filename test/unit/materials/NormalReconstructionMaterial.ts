import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DepthTexture } from "three";
import { NormalReconstructionMaterial } from "postprocessing";

describe("NormalReconstructionMaterial", () => {

	it("accepts and clears a depth texture", () => {

		const material = new NormalReconstructionMaterial();
		const depth = new DepthTexture();

		material.depthBuffer = depth;
		assert.equal(material.depthBuffer, depth);

		material.depthBuffer = null;
		assert.equal(material.depthBuffer, null);

	});

});
