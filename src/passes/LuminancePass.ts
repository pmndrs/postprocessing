import { RenderTargetResource } from "../core/io/RenderTargetResource.js";
import { TextureResource } from "../core/io/TextureResource.js";
import { Pass } from "../core/Pass.js";
import { LuminanceHighPassMaterial } from "../materials/LuminanceHighPassMaterial.js";

/**
 * A luminance pass.
 *
 * @category Passes
 */

export class LuminancePass extends Pass<LuminanceHighPassMaterial> {

	/**
	 * Identifies the luminance buffer.
	 */

	private static readonly BUFFER_LUMINANCE = "luminance";

	/**
	 * The luminance buffer resource.
	 */

	private readonly buffer: RenderTargetResource;

	/**
	 * Constructs a new luminance pass.
	 */

	constructor() {

		super("LuminancePass");

		this.buffer = this.setBuffer(LuminancePass.BUFFER_LUMINANCE);
		this.fullscreenMaterial = new LuminanceHighPassMaterial();

	}

	/**
	 * The luminance texture.
	 */

	get texture(): TextureResource {

		return this.buffer.texture;

	}

	protected override onInputChange(): void {

		// The output buffer settings depend on the input buffer.
		const renderTarget = this.in.defaultBuffer?.renderTarget ?? null;

		// Use the size of the input buffer as the base size for the target buffer.
		this.resolution.setSource(renderTarget?.resolution ?? null);

		if(renderTarget === null) {

			return;

		}

		this.buffer.descriptor.texture.setValues(
			renderTarget.descriptor.texture.values
		);

	}

	override render(): void {

		this.setRenderTarget(this.buffer.value);
		this.renderFullscreen();

	}

}
