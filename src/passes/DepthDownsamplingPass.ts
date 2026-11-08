import { FloatType, NearestFilter } from "three";
import { RenderTargetResource } from "../core/io/RenderTargetResource.js";
import { TextureResource } from "../core/io/TextureResource.js";
import { Pass } from "../core/Pass.js";
import { GBuffer } from "../enums/GBuffer.js";
import { DepthDownsamplingMaterial } from "../materials/DepthDownsamplingMaterial.js";

/**
 * A downsampling pass that picks the most representative depth (and normal) in 2x2 texel neighborhoods.
 *
 * @category Passes
 */

export class DepthDownsamplingPass extends Pass<DepthDownsamplingMaterial> {

	/**
	 * Identifies the depth output buffer.
	 */

	private static readonly BUFFER_DEPTH = "depth";

	/**
	 * The depth render target resource.
	 */

	private readonly buffer: RenderTargetResource;

	/**
	 * Constructs a new depth downsampling pass.
	 */

	constructor() {

		super("DepthDownsamplingPass");

		this.fullscreenMaterial = new DepthDownsamplingMaterial();
		this.requireTextures(GBuffer.DEPTH, GBuffer.NORMAL);

		this.buffer = this.setBuffer(DepthDownsamplingPass.BUFFER_DEPTH, {
			minFilter: NearestFilter,
			magFilter: NearestFilter,
			depthBuffer: false,
			type: FloatType
		});

	}

	/**
	 * The output texture.
	 */

	get texture(): TextureResource {

		return this.buffer.texture;

	}

	protected override onInputChange(): void {

		this.fullscreenMaterial.depthBuffer = this.in.buffers.get(GBuffer.DEPTH)?.value ?? null;
		this.fullscreenMaterial.normalBuffer = this.in.buffers.get(GBuffer.NORMAL)?.value ?? null;

		// Use the size of the input depth buffer as the base size for the target buffer.
		const renderTarget = this.in.buffers.get(GBuffer.DEPTH)?.renderTarget;
		this.resolution.setSource(renderTarget?.resolution ?? null);

	}

	protected override onResolutionChange(): void {

		const { baseWidth, baseHeight, width, height } = this.resolution;
		this.fullscreenMaterial.setSize(baseWidth, baseHeight);
		this.buffer.resolution.setSize(width, height);

	}

	override checkRequirements(): void {

		if(this.renderer === null) {

			return;

		}

		const gl = this.renderer.getContext();
		const renderable = gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float");

		if(renderable === null) {

			throw new Error("Rendering to a float texture is not supported");

		}

	}

	override render(): void {

		this.setRenderTarget(this.buffer.value);
		this.renderFullscreen();

	}

}
