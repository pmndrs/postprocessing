import { HalfFloatType, NearestFilter, RGFormat, WebGLRenderTarget } from "three";
import { RenderTargetResource } from "../core/io/RenderTargetResource.js";
import { TextureResource } from "../core/io/TextureResource.js";
import { Pass } from "../core/Pass.js";
import { GBuffer } from "../enums/GBuffer.js";
import { NormalReconstructionMaterial } from "../materials/NormalReconstructionMaterial.js";
import { createRenderTarget } from "../utils/functions/rendertarget.js";

/**
 * Reconstructs view-space normals from {@link GBuffer.DEPTH}.
 *
 * The camera must match the one that produced the depth buffer.
 *
 * @category Passes
 */

export class NormalReconstructionPass extends Pass<NormalReconstructionMaterial> {

	/**
	 * The normal render target resource.
	 */

	private readonly buffer: RenderTargetResource;

	/**
	 * The pass-owned target used when the frame graph doesn't supply one.
	 */

	private readonly target: WebGLRenderTarget;

	/**
	 * Constructs a new normal reconstruction pass.
	 */

	constructor() {

		super("NormalReconstructionPass");

		this.fullscreenMaterial = new NormalReconstructionMaterial();
		this.requireTextures(GBuffer.DEPTH);

		this.buffer = this.setBuffer(GBuffer.NORMAL, {
			name: GBuffer.NORMAL,
			minFilter: NearestFilter,
			magFilter: NearestFilter,
			type: HalfFloatType,
			format: RGFormat
		});

		// Expose the texture when consumers connect. Three allocates GPU storage on first use.
		const attachments = [GBuffer.NORMAL];
		this.target = createRenderTarget(this.buffer.descriptor, attachments);
		this.disposables.add(this.target);
		this.buffer.setRenderTarget(this.target, attachments);

	}

	/**
	 * The reconstructed normals, encoded like {@link GBuffer.NORMAL}.
	 */

	get texture(): TextureResource {

		return this.buffer.texture;

	}

	protected override onInputChange(): void {

		const target = this.in.buffers.get(GBuffer.DEPTH)?.renderTarget;
		this.resolution.setSource(target?.resolution ?? null);

	}

	protected override onResolutionChange(): void {

		if(this.buffer.value === this.target) {

			const { width, height } = this.buffer.resolution;
			this.target.setSize(width, height);

		}

	}

	override checkRequirements(): void {

		if(this.renderer === null) {

			return;

		}

		const gl = this.renderer.getContext();
		const renderable = gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float");

		if(renderable === null) {

			throw new Error("Rendering to a half-float texture is not supported");

		}

	}

	override render(): void {

		// The input texture may be allocated after the pass is connected.
		const material = this.fullscreenMaterial;
		material.depthBuffer = this.in.buffers.get(GBuffer.DEPTH)?.value ?? null;
		const target = this.buffer.value;

		if(this.camera === null || material.depthBuffer === null || target === null) {

			return;

		}

		material.copyCameraSettings(this.camera);
		this.setRenderTarget(target);
		this.renderFullscreen();

	}

	override dispose(): void {

		this.resolution.setSource(null);
		super.dispose();

	}

}
