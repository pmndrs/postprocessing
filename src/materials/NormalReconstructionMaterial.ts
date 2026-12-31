import { Texture, Uniform } from "three";
import { FullscreenMaterial } from "./FullscreenMaterial.js";

import fragmentShader from "./shaders/normal-reconstruction.frag";

/**
 * Reconstructs octahedrally encoded view-space normals from a depth texture.
 *
 * @see {@link FullscreenMaterial.copyCameraSettings} for setting the camera that produced the depth buffer.
 * @see https://atyuwen.github.io/posts/normal-reconstruction/
 * @category Materials
 */

export class NormalReconstructionMaterial extends FullscreenMaterial {

	/**
	 * Constructs a new normal reconstruction material.
	 */

	constructor() {

		super({
			name: "NormalReconstructionMaterial",
			fragmentShader,
			uniforms: {
				depthBuffer: new Uniform(null)
			}
		});

	}

	/**
	 * The input depth buffer.
	 */

	get depthBuffer(): Texture | null {

		return this.uniforms.depthBuffer.value as Texture | null;

	}

	set depthBuffer(value: Texture | null) {

		this.uniforms.depthBuffer.value = value;

	}

}
