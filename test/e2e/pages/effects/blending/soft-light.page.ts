import { SoftLightBlendFunction } from "postprocessing";
import { Camera, Mesh, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer, WebGLRenderTarget } from "three";

/**
 * Renders three soft light cases in one pixel using the public blend function.
 *
 * @return The normalized RGB channels of the rendered pixel.
 */

function readSoftLightPixel(): number[] {

	const { shader } = new SoftLightBlendFunction();

	if(shader === null) {

		throw new Error("SoftLightBlendFunction is missing its shader");

	}

	const renderer = new WebGLRenderer();
	const target = new WebGLRenderTarget(1, 1);
	const geometry = new PlaneGeometry(2, 2);

	const material = new ShaderMaterial({
		vertexShader: "void main() { gl_Position = vec4(position, 1.0); }",
		fragmentShader: `${shader}
			void main() {
				vec4 dst = vec4(0.5, 0.5, 0.125, 1.0);
				vec4 src = vec4(0.5, 0.75, 0.75, 1.0);
				gl_FragColor = blend(dst, src, 1.0);
			}`
	});

	const scene = new Scene();
	scene.add(new Mesh(geometry, material));
	const pixel = new Uint8Array(4);

	renderer.setRenderTarget(target);
	renderer.render(scene, new Camera());
	renderer.readRenderTargetPixels(target, 0, 0, 1, 1, pixel);

	return Array.from(pixel.subarray(0, 3), (channel) => channel / 255);

}

document.getElementById("pixel")!.textContent = readSoftLightPixel().join(",");
