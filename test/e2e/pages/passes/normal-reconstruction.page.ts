import { BufferDebugPass, FrameGraph, GBuffer, NormalReconstructionPass } from "postprocessing";
import { DataTexture, FloatType, OrthographicCamera, RedFormat, WebGLRenderer } from "three";

/**
 * Reads the displayed normals on either side of the edge between two planes.
 *
 * @return The normalized RGBA channels of the two adjacent pixels.
 */

function readNormalPixels(): number[] {

	// A 45 degree slope next to a flat surface. The closest depth at x=3 belongs to the wrong surface.
	const row = [0.1, 0.2, 0.3, 0.4, 0.425, 0.425, 0.425, 0.425];
	const depth = new DataTexture(new Float32Array([...row, ...row, ...row]), 8, 3, RedFormat, FloatType);
	depth.needsUpdate = true;

	const renderer = new WebGLRenderer();
	renderer.debug.onShaderError = (gl, program, vertex, fragment) => {

		throw new Error([
			gl.getProgramInfoLog(program),
			gl.getShaderInfoLog(vertex),
			gl.getShaderInfoLog(fragment)
		].join("\n"));

	};

	renderer.setSize(8, 3);
	const graph = new FrameGraph({ renderer });
	const pass = new NormalReconstructionPass();
	pass.camera = new OrthographicCamera(-4, 4, 1.5, -1.5, 1, 11);
	pass.in.setBuffer(GBuffer.DEPTH, depth);

	const display = new BufferDebugPass(new Set([GBuffer.NORMAL]));
	display.viewSize = 0;
	display.read(pass);
	graph.add(pass, display);
	graph.output(display);
	display.bufferFocus = GBuffer.NORMAL;
	graph.render();

	const gl = renderer.getContext();
	const data = new Uint8Array(8);
	gl.readPixels(3, 1, 2, 1, gl.RGBA, gl.UNSIGNED_BYTE, data);

	graph.dispose();
	depth.dispose();
	renderer.dispose();

	return Array.from(data, channel => channel / 255);

}

document.getElementById("pixels")!.textContent = readNormalPixels().join(",");
