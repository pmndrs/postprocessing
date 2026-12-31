import { Texture, Uniform } from "three";
import { FullscreenMaterial } from "./FullscreenMaterial.js";

import fragmentShader from "./shaders/convolution.box.frag";

/**
 * Box blur material options.
 *
 * @category Materials
 */

export interface BoxBlurMaterialOptions {

	/**
	 * Indicates whether bilateral filtering is enabled.
	 *
	 * @defaultValue false
	 */

	bilateral?: boolean;

	/**
	 * The kernel size.
	 *
	 * @remarks Must be an odd number.
	 * @defaultValue 5
	 */

	kernelSize?: number;

}

/**
 * A fast box blur material that supports depth-based bilateral filtering.
 *
 * @category Materials
 */

export class BoxBlurMaterial extends FullscreenMaterial implements BoxBlurMaterialOptions {

	/**
	 * Constructs a new box blur material.
	 *
	 * @param options - The options.
	 */

	constructor({ bilateral = false, kernelSize = 5 }: BoxBlurMaterialOptions = {}) {

		super({
			name: "BoxBlurMaterial",
			fragmentShader,
			uniforms: {
				depthBuffer: new Uniform(null),
				normalDepthBuffer: new Uniform(null),
				scale: new Uniform(1.0),
				distanceThreshold: new Uniform(0.1)
			}
		});

		this.bilateral = bilateral;
		this.kernelSize = kernelSize;

	}

	get kernelSize(): number {

		return this.defines.KERNEL_SIZE as number;

	}

	set kernelSize(value: number) {

		if(value % 2 === 0) {

			throw new Error("The kernel size must be an odd number");

		}

		this.defines.KERNEL_SIZE = value;
		this.defines.KERNEL_SIZE_HALF = Math.floor(value / 2);
		this.defines.INV_KERNEL_SIZE_SQ = (1 / value ** 2).toFixed(9);
		this.needsUpdate = true;

	}

	/**
	 * The blur scale.
	 */

	get scale(): number {

		return this.uniforms.scale.value as number;

	}

	set scale(value: number) {

		this.uniforms.scale.value = value;

	}

	/**
	 * The depth buffer.
	 */

	set depthBuffer(value: Texture) {

		this.uniforms.depthBuffer.value = value;

	}

	/**
	 * A combined normal-depth buffer. Set to `null` to use {@link depthBuffer} instead.
	 */

	set normalDepthBuffer(value: Texture | null) {

		this.uniforms.normalDepthBuffer.value = value;

		if(value !== null) {

			this.defines.NORMAL_DEPTH = true;

		} else {

			delete this.defines.NORMAL_DEPTH;

		}

		this.needsUpdate = true;

	}

	get bilateral(): boolean {

		return (this.defines.BILATERAL !== undefined);

	}

	set bilateral(value: boolean) {

		if(value) {

			this.defines.BILATERAL = true;

		} else {

			delete this.defines.BILATERAL;

		}

		this.needsUpdate = true;

	}

	/**
	 * The maximum difference in camera-space Z between the center and a neighboring sample, in world units.
	 *
	 * @remarks Negative distances are treated as zero.
	 * @defaultValue 0.1
	 */

	get worldDistanceThreshold(): number {

		return this.uniforms.distanceThreshold.value as number;

	}

	set worldDistanceThreshold(value: number) {

		this.uniforms.distanceThreshold.value = Math.max(value, 0.0);

	}

}
