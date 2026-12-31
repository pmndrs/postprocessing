import { BoxBlurMaterial, ShaderChunkExtensions } from "postprocessing";

import {
	Camera,
	DataTexture,
	FloatType,
	Mesh,
	OrthographicCamera,
	PerspectiveCamera,
	PlaneGeometry,
	RedFormat,
	RGBAFormat,
	Scene,
	Vector3,
	WebGLRenderer,
	WebGLRenderTarget
} from "three";

/**
 * Renders the box blur cases and reads their left pixels.
 *
 * @return The RGBA values for each case.
 */

function readBoxBlurPixels(): Record<string, number[]> {

	ShaderChunkExtensions.register();

	const renderer = new WebGLRenderer();
	renderer.debug.onShaderError = (gl, program, vertex, fragment) => {

		throw new Error([
			gl.getProgramInfoLog(program),
			gl.getShaderInfoLog(vertex),
			gl.getShaderInfoLog(fragment)
		].join("\n"));

	};

	const target = new WebGLRenderTarget(2, 1);
	const input = new DataTexture(new Uint8Array([255, 0, 0, 255, 0, 0, 255, 255]), 2, 1);
	const depthData = new Float32Array([0.0625, 0.125]);
	const depthBuffer = new DataTexture(depthData, 2, 1, RedFormat, FloatType);
	const normalDepthData = new Float32Array([0, 0, 0, depthData[0], 0, 0, 0, depthData[1]]);
	const normalDepthBuffer = new DataTexture(normalDepthData, 2, 1, RGBAFormat, FloatType);
	input.needsUpdate = true;
	depthBuffer.needsUpdate = true;
	normalDepthBuffer.needsUpdate = true;

	const material = new BoxBlurMaterial();
	material.inputBuffer = input;
	material.depthBuffer = depthBuffer;
	material.setSize(2, 1);
	material.copyCameraSettings(new OrthographicCamera(-1, 1, 1, -1, 1, 33));

	const geometry = new PlaneGeometry(2, 2);
	const scene = new Scene();
	scene.add(new Mesh(geometry, material));
	const camera = new Camera();
	renderer.setRenderTarget(target);

	/**
	 * Renders the active blur variant and reads its left pixel.
	 *
	 * @return The RGBA values of the left pixel.
	 */

	function readPixel(): number[] {

		const pixel = new Uint8Array(4);
		renderer.render(scene, camera);
		renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixel);
		return Array.from(pixel);

	}

	const box = readPixel();
	material.kernelSize = 1;
	const oneTap = readPixel();
	material.kernelSize = 5;

	material.bilateral = true;
	const defaultBilateral = readPixel();
	material.worldDistanceThreshold = 3;
	const wideOrthographic = readPixel();
	material.worldDistanceThreshold = 1.5;
	depthData[1] = depthData[0];
	depthBuffer.needsUpdate = true;
	material.normalDepthBuffer = normalDepthBuffer;
	const packedDepth = readPixel();
	material.normalDepthBuffer = null;
	const flatDepth = readPixel();

	// Keep the samples two world units apart under a different projection and clip range.
	const perspective = new PerspectiveCamera(50, 2, 1, 17);
	const position = new Vector3();
	depthData[0] = position.set(0, 0, -3).project(perspective).z * 0.5 + 0.5;
	depthData[1] = position.set(0, 0, -5).project(perspective).z * 0.5 + 0.5;
	depthBuffer.needsUpdate = true;
	material.copyCameraSettings(perspective);
	material.kernelSize = 3;

	material.worldDistanceThreshold = 3;
	const widePerspective = readPixel();
	material.worldDistanceThreshold = 1.5;
	const narrowPerspective = readPixel();

	// Exercise the renderer's shader defines with equivalent depth samples on every test device.
	depthData[0] = 1.0 - depthData[0];
	depthData[1] = 1.0 - depthData[1];
	depthBuffer.needsUpdate = true;
	material.defines.USE_REVERSED_DEPTH_BUFFER = true;
	material.needsUpdate = true;
	const reversed = readPixel();

	const logFar = Math.log2(perspective.far + 1.0);
	depthData.set([Math.log2(4.0) / logFar, Math.log2(6.0) / logFar]);
	depthBuffer.needsUpdate = true;
	delete material.defines.USE_REVERSED_DEPTH_BUFFER;
	material.defines.USE_LOGARITHMIC_DEPTH_BUFFER = true;
	material.needsUpdate = true;
	const logarithmic = readPixel();
	normalDepthData[3] = depthData[0];
	normalDepthData[7] = depthData[1];
	normalDepthBuffer.needsUpdate = true;
	depthData[1] = depthData[0];
	depthBuffer.needsUpdate = true;
	material.normalDepthBuffer = normalDepthBuffer;
	const packedLogarithmic = readPixel();

	material.normalDepthBuffer = null;
	material.copyCameraSettings(new OrthographicCamera(-1, 1, 1, -1, 1, 33));
	depthData.set([0.0625, 0.125]);
	depthBuffer.needsUpdate = true;
	const orthographicWithLogEnabled = readPixel();

	material.dispose();
	geometry.dispose();
	input.dispose();
	depthBuffer.dispose();
	normalDepthBuffer.dispose();
	target.dispose();
	renderer.dispose();

	return {
		box,
		oneTap,
		defaultBilateral,
		wideOrthographic,
		packedDepth,
		flatDepth,
		widePerspective,
		narrowPerspective,
		reversed,
		logarithmic,
		packedLogarithmic,
		orthographicWithLogEnabled
	};

}

document.getElementById("pixels")!.textContent = JSON.stringify(readBoxBlurPixels());
