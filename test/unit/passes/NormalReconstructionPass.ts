import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DepthTexture, HalfFloatType, PerspectiveCamera, RGFormat, WebGLRenderer, WebGLRenderTarget } from "three";
import { BufferDebugPass, GBuffer, GeometryPass, NormalReconstructionPass } from "postprocessing";
import { WebGLRendererMock } from "../../support/WebGLRendererMock.ts";

describe("NormalReconstructionPass", () => {

	it("requires only depth and exposes a named normal texture to consumers", () => {

		const pass = new NormalReconstructionPass();
		const consumer = new BufferDebugPass(new Set([GBuffer.NORMAL]));
		consumer.read(pass);

		assert.deepEqual(pass.requiredTextures, [GBuffer.DEPTH]);
		assert.equal(consumer.in.buffers.get(GBuffer.NORMAL), pass.texture);
		const descriptor = pass.texture.renderTarget!.descriptor;
		assert.equal(descriptor.type, HalfFloatType);
		assert.equal(descriptor.texture.values.format, RGFormat);

	});

	it("follows the size of the depth texture until disconnected", () => {

		const geometry = new GeometryPass();
		const pass = new NormalReconstructionPass();
		pass.read(geometry);

		geometry.resolution.setSize(160, 90);
		const output = pass.texture.renderTarget!.value!;
		assert.equal(output.width, 160);
		assert.equal(output.height, 90);

		pass.in.remove(geometry.out);
		geometry.resolution.setSize(320, 180);
		assert.equal(output.width, 160);
		assert.equal(output.height, 90);

	});

	it("only resizes and disposes its own render target", () => {

		const pass = new NormalReconstructionPass();
		const output = pass.texture.renderTarget!;
		const owned = output.value!;
		const external = new WebGLRenderTarget(16, 8);
		let disposed = false;
		owned.addEventListener("dispose", () => {

			disposed = true;

		});

		external.addEventListener("dispose", () => assert.fail("The pass disposed a shared target"));
		output.setRenderTarget(external, [GBuffer.NORMAL]);
		pass.resolution.setSize(64, 32);
		assert.equal(pass.texture.value, external.texture);
		assert.equal(external.width, 16);
		assert.equal(external.height, 8);
		pass.dispose();
		assert.equal(disposed, true);

	});

	it("does not draw to the canvas when the output is detached", () => {

		const pass = new NormalReconstructionPass();
		const renderer = new WebGLRendererMock() as WebGLRenderer;
		renderer.getScissorTest = () => false;
		renderer.setRenderTarget = () => assert.fail("No render target is available");
		pass.renderer = renderer;
		pass.camera = new PerspectiveCamera();
		pass.in.setBuffer(GBuffer.DEPTH, new DepthTexture());
		pass.texture.renderTarget!.setRenderTarget(null, []);
		pass.render();

	});

	it("reads the current depth texture even if it is allocated after connection", () => {

		const pass = new NormalReconstructionPass();
		pass.camera = new PerspectiveCamera();
		const depth = pass.in.setBuffer(GBuffer.DEPTH, null);
		depth.value = new DepthTexture();
		pass.render();
		assert.equal(pass.fullscreenMaterial.depthBuffer, depth.value);

		depth.value = null;
		pass.render();
		assert.equal(pass.fullscreenMaterial.depthBuffer, null);

	});

});
