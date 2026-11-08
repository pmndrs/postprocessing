import {
	Mesh,
	MeshBasicMaterial,
	OrthographicCamera,
	PlaneGeometry,
	Scene,
	Texture,
	WebGLProgramParametersWithUniforms
} from "three";

import { Input } from "../core/io/Input.js";
import { Pass } from "../core/Pass.js";
import { GBuffer } from "../enums/GBuffer.js";
import { GBufferDebug } from "../enums/GBufferDebug.js";
import { BufferDebugMaterial } from "../materials/BufferDebugMaterial.js";

/**
 * A debug pass that visualizes all input buffers.
 *
 * @remarks This pass should be added last since it adds an overlay.
 * @category Passes
 */

export class BufferDebugPass extends Pass<BufferDebugMaterial> {

	/**
	 * @see {@link viewSize}
	 */

	private _viewSize: number;

	/**
	 * @see {@link columns}
	 */

	private _columns: number;

	/**
	 * @see {@link bufferFocus}
	 */

	private _bufferFocus: string | null;

	/**
	 * A list of meshes that are used to render the input textures.
	 */

	private views: Mesh[];

	/**
	 * A scene that contains the debug meshes.
	 */

	private debugScene: Scene;

	/**
	 * A debug camera.
	 */

	private debugCamera: OrthographicCamera;

	/**
	 * Constructs a new buffer debug pass.
	 *
	 * @param gBufferComponents - G-Buffer components that should be visualized.
	 */

	constructor(gBufferComponents?: Set<GBuffer>) {

		super("BufferDebugPass");

		this.createDefaultBuffer();
		this.fullscreenMaterial = new BufferDebugMaterial();

		this._viewSize = 0.1;
		this._columns = 3;
		this._bufferFocus = null;

		this.views = [];
		this.debugScene = new Scene();
		this.debugCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

		if(gBufferComponents !== undefined) {

			this.requireTextures(...gBufferComponents);

		}

	}

	/**
	 * The size of each texture view relative to the screen size.
	 *
	 * Set to `0.0` to disable the buffer preview.
	 *
	 * @defaultValue 0.1
	 */

	get viewSize(): number {

		return this._viewSize;

	}

	set viewSize(value: number) {

		this._viewSize = value;
		this.updateViews();

	}

	/**
	 * Limits the amount of texture views per row.
	 *
	 * Set to `0` to disable the buffer preview.
	 *
	 * @defaultValue 3
	 */

	get columns(): number {

		return this._columns;

	}

	set columns(value: number) {

		this._columns = value;
		this.updateViews();

	}

	/**
	 * The name of the buffer that should be rendered in fullscreen mode.
	 *
	 * The value must match with one of the buffer names. G-Buffer textures use the string value of the respective
	 * {@link GBuffer} component as their name.
	 *
	 * @see {@link GBuffer} for rendering specific G-Buffer components.
	 * @see {@link GBufferDebug} for computed G-Buffer components.
	 * @defaultValue null
	 */

	get bufferFocus(): string | null {

		return this._bufferFocus;

	}

	set bufferFocus(value: GBuffer | GBufferDebug | string | null) {

		this._bufferFocus = value;
		this.updateInputBuffer();

	}

	/**
	 * Sets the input buffer based on the currently selected buffer.
	 */

	private updateInputBuffer(): void {

		const material = this.fullscreenMaterial;
		material.bufferFocus = this.bufferFocus;

		if(this.bufferFocus !== null && this.in.buffers.has(this.bufferFocus)) {

			material.inputBuffer = this.in.buffers.get(this.bufferFocus)?.value ?? null;
			material.colorSpaceConversion = false;

		} else {

			material.inputBuffer = this.in.defaultBuffer?.value ?? null;
			material.colorSpaceConversion = true;

		}

	}

	/**
	 * Updates the texture views.
	 */

	private updateViews(): void {

		const { width, height } = this.resolution;
		const views = this.views;

		for(const view of views) {

			view.visible = false;

		}

		if(this.viewSize <= 0.0 || this.columns <= 0) {

			return;

		}

		const columns = Math.min(this.columns, views.length);
		const rows = Math.ceil(views.length / columns);
		const maxViewHeight = 1.0 / rows;
		const maxViewWidth = 1.0 / columns;
		const size = Math.min(this.viewSize, maxViewHeight, maxViewWidth);

		const sizeHalf = size * 0.5;
		const viewSizeX = size * width;
		const viewSizeY = size * height;

		const startX = width - sizeHalf * width;
		let offsetX = startX;
		let offsetY = sizeHalf * height;

		for(let i = 0, l = views.length, y = 0; y < rows; ++y) {

			for(let x = 0; x < columns && i < l; ++x, ++i) {

				const view = views[i];
				this.debugScene.add(view);
				view.scale.set(viewSizeX, viewSizeY, 1);
				view.position.set(offsetX, offsetY, 0);
				view.visible = true;
				offsetX -= viewSizeX;

			}

			offsetX = startX;
			offsetY += viewSizeY;

		}

	}

	protected override onResolutionChange(): void {

		const { width, height } = this.resolution;
		const debugCamera = this.debugCamera;
		debugCamera.left = 0;
		debugCamera.right = width;
		debugCamera.top = height;
		debugCamera.bottom = 0;
		debugCamera.updateProjectionMatrix();

		this.updateViews();

	}

	protected override onInputChange(): void {

		this.fullscreenMaterial.depthBuffer = this.in.buffers.get(GBuffer.DEPTH)?.value ?? null;

		for(const view of this.views) {

			view.dispose();
			view.geometry.dispose();
			(view.material as MeshBasicMaterial).dispose();
			this.debugScene.remove(view);

		}

		const capturedTextures = new WeakSet<Texture>();
		this.views = [];

		for(const entry of this.in.buffers) {

			if(entry[0] === Input.BUFFER_DEFAULT || entry[1].value === null || capturedTextures.has(entry[1].value)) {

				continue;

			}

			const view = new Mesh(
				new PlaneGeometry(),
				new MeshBasicMaterial({
					map: entry[1].value
				})
			);

			view.material.onBeforeCompile = (parameters: WebGLProgramParametersWithUniforms) => {

				// Disable color space conversion.
				parameters.fragmentShader = parameters.fragmentShader.replace("#include <colorspace_fragment>", "");

			};

			view.name = entry[0];
			this.views.push(view);
			capturedTextures.add(entry[1].value);

		}

		this.updateViews();
		this.updateInputBuffer();

	}

	override render(): void {

		this.setRenderTarget(this.out.defaultBuffer?.value);
		this.renderFullscreen();
		this.renderer?.render(this.debugScene, this.debugCamera);

	}

}
