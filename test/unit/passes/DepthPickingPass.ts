import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DepthCopyMode, DepthPickingPass } from "postprocessing";
import { Vector2, WebGLRenderTarget, type WebGLRenderer } from "three";

describe("DepthPickingPass", () => {

	it("can be instantiated", () => {

		assert.doesNotThrow(() => new DepthPickingPass());

	});

	it("can be disposed", () => {

		const object = new DepthPickingPass();
		assert.doesNotThrow(() => object.dispose());

	});

	it("reads both modes from the depth output and clamps full-mode picks to the viewport edges", async() => {

		const pass = new DepthPickingPass(DepthCopyMode.FULL);
		const target = new WebGLRenderTarget(4, 3);
		pass.texture.renderTarget!.setRenderTarget(target, []);

		const coordinates: number[][] = [];
		const readRenderTargetPixels: WebGLRenderer["readRenderTargetPixels"] = (buffer, x, y, width, height, data) => {

			assert.equal(buffer, target);
			assert.equal(width, 1);
			assert.equal(height, 1);
			coordinates.push([x, y]);
			(data as Float32Array)[0] = 0.25;

		};

		let renders = 0;
		pass.renderer = {
			capabilities: {},
			readRenderTargetPixels,
			setRenderTarget: (buffer: WebGLRenderTarget) => { assert.equal(buffer, target); },
			render: () => { ++renders; }
		} as unknown as WebGLRenderer;

		assert.equal(await pass.readDepth(new Vector2(-0.2, 0.2)), 0.25);
		assert.equal(await pass.readDepth(new Vector2(1, 1)), 0.25);
		assert.equal(await pass.readDepth(new Vector2(-1.5, -1.5)), 0.25);
		assert.deepEqual(coordinates, [[1, 1], [3, 2], [0, 0]]);

		pass.mode = DepthCopyMode.SINGLE;
		target.setSize(1, 1);
		const depth = pass.readDepth(new Vector2());
		assert.equal(coordinates.length, 3);
		pass.render();
		assert.equal(await depth, 0.25);
		assert.equal(renders, 1);
		assert.deepEqual(coordinates.at(-1), [0, 0]);

		pass.dispose();
		target.dispose();

	});

	it("resolves full-mode picks before the depth target is available", async() => {

		const pass = new DepthPickingPass(DepthCopyMode.FULL);
		assert.equal(await pass.readDepth(new Vector2()), 0);
		pass.dispose();

	});

});
