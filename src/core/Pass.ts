import {
	Camera,
	EventDispatcher,
	Material,
	Object3D,
	Scene,
	Texture,
	Vector2,
	WebGLRenderer,
	WebGLRenderTarget
} from "three";

import { CompositeMap } from "../utils/CompositeMap.js";
import { IdManager } from "../utils/IdManager.js";
import { ReadonlyTimer } from "../utils/ReadonlyTimer.js";
import { SceneEvent, SceneEventTarget } from "../utils/SceneEventTarget.js";
import { Disposable } from "./Disposable.js";
import { FullscreenRenderOperation } from "./FullscreenRenderOperation.js";
import { GBufferSchema } from "./io/gbuffer/GBufferSchema.js";
import { InOut } from "./io/InOut.js";
import { Input } from "./io/Input.js";
import { Output } from "./io/Output.js";
import { RenderTargetDescriptorOptions } from "./io/RenderTargetDescriptor.js";
import { RenderTargetResource } from "./io/RenderTargetResource.js";
import { TextureResource } from "./io/TextureResource.js";
import { RenderOperation } from "./RenderOperation.js";
import { RenderTask, RenderTaskEventMap } from "./RenderTask.js";
import { Resolution } from "./Resolution.js";
import { Scissor } from "./Scissor.js";
import { Viewport } from "./Viewport.js";

const v = /* @__PURE__ */ new Vector2();

/**
 * A pass that can be used to build a frame graph.
 *
 * @category Core
 */

export abstract class Pass<TMaterial extends Material | null = null>
	extends EventDispatcher<RenderTaskEventMap> implements RenderTask {

	/**
	 * An ID manager.
	 */

	private static readonly idManager = /* @__PURE__ */ new IdManager();

	/**
	 * A listener for `childadded` events dispatched by the scene.
	 */

	private readonly sceneChildAddedListener: (event: SceneEvent) => void;

	/**
	 * A listener for `childremoved` events dispatched by the scene.
	 */

	private readonly sceneChildRemovedListener: (event: SceneEvent) => void;

	/**
	 * A fullscreen render operation.
	 *
	 * This operation will be instantiated lazily for passes that actually use it.
	 */

	private fullscreenRenderOperation: FullscreenRenderOperation<TMaterial> | null;

	// #region Backing Data

	/**
	 * @see {@link Pass.prototype.name|name}
	 */

	private _name: string;

	/**
	 * @see {@link enabled}
	 */

	private _enabled: boolean;

	/**
	 * @see {@link timer}
	 */

	private _timer: ReadonlyTimer | null;

	/**
	 * @see {@link renderer}
	 */

	private _renderer: WebGLRenderer | null;

	// #region Internal

	/**
	 * @see {@link mainScene}
	 */

	private _mainScene: Scene | null;

	/**
	 * @see {@link mainCamera}
	 */

	private _mainCamera: Camera | null;

	/**
	 * @see {@link subtasks}
	 */

	private _subtasks: Pass<Material | null>[];

	/**
	 * @see {@link requiredTextures}
	 */

	private _requiredTextures: readonly string[];

	// #endregion

	/**
	 * @see {@link scene}
	 */

	private _scene: Scene | null;

	/**
	 * @see {@link camera}
	 */

	private _camera: Camera | null;

	// #endregion

	readonly id: number;
	readonly in: Input;
	readonly out: Output;
	readonly inOut: InOut;
	readonly resolution: Resolution;
	readonly viewport: Viewport;
	readonly scissor: Scissor;

	/**
	 * A collection of inline render operations that are owned by this task.
	 */

	protected readonly operations: Set<RenderOperation>;

	/**
	 * A collection of objects that will be disposed together with this pass.
	 */

	protected readonly disposables: Set<Disposable>;

	/**
	 * Constructs a new pass.
	 *
	 * @param name - The name of this pass.
	 */

	constructor(name: string) {

		super();

		this.id = Pass.idManager.getNextId();

		this.sceneChildAddedListener = (event) => this.onSceneChildAdded(event.child);
		this.sceneChildRemovedListener = (event) => this.onSceneChildRemoved(event.child);

		this._name = name;
		this._enabled = true;
		this._timer = null;
		this._renderer = null;
		this._mainScene = null;
		this._mainCamera = null;
		this._scene = null;
		this._camera = null;
		this._subtasks = [];
		this._requiredTextures = [];

		this.in = new Input();
		this.out = new Output();
		this.inOut = new InOut();
		this.resolution = new Resolution();
		this.viewport = new Viewport();
		this.scissor = new Scissor();
		this.disposables = new Set();
		this.operations = new Set();
		this.fullscreenRenderOperation = null;

		// Update the viewport/scissor base size.
		this.resolution.addEventListener("change", () => this.updateViewportAndScissor());
		this.resolution.addEventListener("change", () => this.updateOutputResourceResolution());

		// Synchronize subpasses.
		this.resolution.addEventListener("change", () => this.updateSubpassResolution());
		this.viewport.addEventListener("change", () => this.updateSubpassViewport());
		this.scissor.addEventListener("change", () => this.updateSubpassScissor());

		// Wire up lifecycle hooks.
		this.in.addEventListener("change", () => this.onInputChange());
		this.out.addEventListener("change", () => this.onOutputChange());
		this.resolution.addEventListener("change", () => this.onResolutionChange());
		this.viewport.addEventListener("change", () => this.onViewportChange());
		this.scissor.addEventListener("change", () => this.onScissorChange());

	}

	// #region Accessors

	get name(): string {

		return this._name;

	}

	protected set name(value: string) {

		this._name = value;

	}

	get enabled(): boolean {

		return this._enabled;

	}

	set enabled(value: boolean) {

		if(this._enabled === value) {

			return;

		}

		this._enabled = value;
		this.dispatchEvent({ type: "toggle" });

	}

	get timer(): ReadonlyTimer | null {

		return this._timer;

	}

	set timer(value: ReadonlyTimer | null) {

		this._timer = value;

		for(const pass of this.subpasses) {

			pass.timer = value;

		}

	}

	get renderer(): WebGLRenderer | null {

		return this._renderer;

	}

	set renderer(value: WebGLRenderer | null) {

		this._renderer = value;

		try {

			if(value?.capabilities !== undefined) {

				this.checkRequirements();

			}

		} catch(e) {

			console.warn(e);
			console.info("Disabling pass:", this);
			this.enabled = false;

		}

		for(const pass of this.subpasses) {

			pass.renderer = value;

		}

	}

	get scene(): Scene | null {

		return this._scene ?? this._mainScene;

	}

	set scene(value: Scene | null) {

		if(this._scene === value) {

			return;

		}

		this.removeSceneListeners();
		const previous = this.scene;
		this._scene = value;
		this.addSceneListeners();
		this.onSceneChange(previous, this.scene);

	}

	get camera(): Camera | null {

		return this._camera ?? this._mainCamera;

	}

	set camera(value: Camera | null) {

		if(this._camera === value) {

			return;

		}

		const previous = this.camera;
		this._camera = value;
		this.onCameraChange(previous, this.camera);

	}

	// #region Internal

	set gBufferSchema(value: GBufferSchema | null) {

		this.in.setGBufferSchema(value);

		for(const subpass of this.subpasses) {

			subpass.gBufferSchema = value;

		}

	}

	set mainScene(value: Scene | null) {

		if(this._mainScene === value) {

			return;

		}

		this.removeSceneListeners();
		const previous = this.scene;
		this._mainScene = value;
		this.addSceneListeners();
		this.onSceneChange(previous, this.scene);

	}

	set mainCamera(value: Camera | null) {

		if(this._mainCamera === value) {

			return;

		}

		const previous = this.camera;
		this._mainCamera = value;
		this.onCameraChange(previous, this.camera);

	}

	get subtasks(): readonly RenderTask[] {

		return this._subtasks;

	}

	// #endregion

	/**
	 * A list of subpasses.
	 *
	 * Subpasses are considered part of this pass; they are included in automatic resource optimizations and will be
	 * disposed together with the parent pass.
	 *
	 * @see {@link renderSubpasses} for rendering subpasses.
	 * @remarks Required textures of subpasses are not automatically merged with the parent `Pass` because subpasses may
	 * be private. Concrete passes are responsible for either wiring up required textures of their subpasses or explicitly
	 * exposing these slots as public settings.
	 */

	get subpasses(): readonly Pass<Material | null>[] {

		return this._subtasks;

	}

	protected set subpasses(value: Pass<Material | null>[]) {

		this.unregisterSubpasses();
		this._subtasks = value;
		Object.freeze(this._subtasks);
		this.registerSubpasses();
		this.setChanged();

	}

	/**
	 * A collection of materials that are used by this pass.
	 *
	 * Materials set via {@link fullscreenMaterial} will be added automatically.
	 */

	protected get materials(): Set<Material> {

		this.fullscreenRenderOperation ??= new FullscreenRenderOperation(this);
		return this.fullscreenRenderOperation.materials;

	}

	/**
	 * The current fullscreen material.
	 */

	get fullscreenMaterial(): TMaterial {

		this.fullscreenRenderOperation ??= new FullscreenRenderOperation(this);
		return this.fullscreenRenderOperation.fullscreenMaterial;

	}

	protected set fullscreenMaterial(value: TMaterial) {

		this.fullscreenRenderOperation ??= new FullscreenRenderOperation(this);
		this.fullscreenRenderOperation.fullscreenMaterial = value;

	}

	get requiredTextures(): readonly string[] {

		return this._requiredTextures;

	}

	// #endregion

	/**
	 * Declares required input textures.
	 *
	 * @remarks This method __replaces__ the current list of required textures.
	 * @param textures - A list of required texture names.
	 */

	protected requireTextures(...textures: string[]): void {

		if(this._requiredTextures.length === textures.length &&
			this._requiredTextures.every((texture, i) => texture === textures[i])) {

			return;

		}

		this._requiredTextures = Object.freeze(textures);
		this.setChanged();

	}

	// #region Lifecycle Hooks

	/**
	 * Checks if the current renderer supports all the features that are required by this pass.
	 *
	 * This method should throw an error if the requirements are not met.
	 *
	 * @throws If the device doesn't meet the requirements.
	 */

	checkRequirements(): void {}

	/**
	 * Performs tasks when the input resources have changed.
	 */

	protected onInputChange(): void {}

	/**
	 * Performs tasks when the output resources have changed.
	 */

	protected onOutputChange(): void {}

	/**
	 * Performs tasks when the {@link resolution} has changed.
	 */

	protected onResolutionChange(): void {}

	/**
	 * Performs tasks when the {@link viewport} has changed.
	 */

	protected onViewportChange(): void {}

	/**
	 * Performs tasks when the {@link scissor} has changed.
	 */

	protected onScissorChange(): void {}

	/**
	 * Performs tasks when the {@link scene} has changed.
	 *
	 * @param previous - The previous scene.
	 * @param current - The new scene.
	 */

	protected onSceneChange(previous: Object3D | null, current: Object3D | null): void {}

	/**
	 * Performs tasks when a child node is added to the current {@link scene}.
	 *
	 * Note: This method will only be called for child nodes and not for the scene itself.
	 *
	 * @param object - The child node that was added.
	 */

	protected onSceneChildAdded(object: Object3D): void {}

	/**
	 * Performs tasks when a child node is removed from the current {@link scene}.
	 *
	 * Note: This method will only be called for child nodes and not for the scene itself.
	 *
	 * @param object - The child node that was removed.
	 */

	protected onSceneChildRemoved(object: Object3D): void {}

	/**
	 * Performs tasks when the {@link camera} has changed.
	 *
	 * @param previous - The previous camera.
	 * @param current - The new camera.
	 */

	protected onCameraChange(previous: Camera | null, current: Camera | null): void {}

	// #endregion

	// #region Subpasses

	/**
	 * Registers the given subpass.
	 *
	 * @param pass - The subpass.
	 */

	private registerSubpass(pass: Pass<Material | null>): void {

		pass.timer = this.timer;
		pass.renderer = this.renderer;

		// Connect input resources; parent data overrides subpass data.
		pass.in.shaderData.add(this.in.shaderData);

		// Note: Connecting the entire live texture collection preserves resources owned by the subpass.
		const textures = pass.in.textures as CompositeMap<string, TextureResource>;
		textures.connect(this.in.textures);

	}

	/**
	 * Unregisters the given subpass.
	 *
	 * @param pass - The subpass.
	 */

	private unregisterSubpass(pass: Pass<Material | null>): void {

		pass.timer = null;
		pass.renderer = null;

		pass.in.shaderData.remove(this.in.shaderData);
		const textures = pass.in.textures as CompositeMap<string, TextureResource>;
		textures.disconnect(this.in.textures);

	}

	/**
	 * Sets the core settings of the current subpasses.
	 */

	private registerSubpasses(): void {

		for(const pass of this.subpasses) {

			this.registerSubpass(pass);

		}

		this.updateSubpassResolution();
		this.updateSubpassViewport();
		this.updateSubpassScissor();

	}

	/**
	 * Unsets the core settings of the current subpasses.
	 */

	private unregisterSubpasses(): void {

		for(const pass of this.subpasses) {

			this.unregisterSubpass(pass);

		}

	}

	/**
	 * Updates the resolution of all subpasses.
	 */

	private updateSubpassResolution(): void {

		const { baseWidth, baseHeight, scaledPixelRatio } = this.resolution;

		for(const pass of this.subpasses) {

			// Use the scaled pixel ratio to keep the resolution scale of the subpasses intact.
			pass.resolution.pixelRatio = scaledPixelRatio;
			pass.resolution.setBaseSize(baseWidth, baseHeight);

		}

	}

	/**
	 * Updates the viewport of all subpasses.
	 */

	private updateSubpassViewport(): void {

		const { baseWidth, baseHeight, scaledPixelRatio } = this.viewport;

		for(const pass of this.subpasses) {

			// Use the scaled pixel ratio to keep the viewport scale of the subpasses intact.
			pass.viewport.pixelRatio = scaledPixelRatio;
			pass.viewport.setBaseSize(baseWidth, baseHeight);

		}

	}

	/**
	 * Updates the scissor of all subpasses.
	 */

	private updateSubpassScissor(): void {

		const { baseWidth, baseHeight, scaledPixelRatio } = this.scissor;

		for(const pass of this.subpasses) {

			// Use the scaled pixel ratio to keep the scissor scale of the subpasses intact.
			pass.scissor.pixelRatio = scaledPixelRatio;
			pass.scissor.setBaseSize(baseWidth, baseHeight);

		}

	}

	// #endregion

	/**
	 * Registers scene child node listeners.
	 */

	private removeSceneListeners(): void {

		if(this.scene === null) {

			return;

		}

		const sceneEventTarget = SceneEventTarget.getInstance(this.scene);
		sceneEventTarget.removeEventListener("childadded", this.sceneChildAddedListener);
		sceneEventTarget.removeEventListener("childremoved", this.sceneChildRemovedListener);

	}

	/**
	 * Registers scene child node listeners.
	 */

	private addSceneListeners(): void {

		if(this.scene === null) {

			return;

		}

		const sceneEventTarget = SceneEventTarget.getInstance(this.scene);
		sceneEventTarget.addEventListener("childadded", this.sceneChildAddedListener);
		sceneEventTarget.addEventListener("childremoved", this.sceneChildRemovedListener);

	}

	/**
	 * Updates the viewport and scissor based on the current resolution.
	 */

	private updateViewportAndScissor(): void {

		const { baseWidth, baseHeight, scaledPixelRatio } = this.resolution;
		this.viewport.pixelRatio = scaledPixelRatio;
		this.viewport.setBaseSize(baseWidth, baseHeight);
		this.scissor.pixelRatio = scaledPixelRatio;
		this.scissor.setBaseSize(baseWidth, baseHeight);

	}

	/**
	 * Updates the resolution of all output render target resources based on the current resolution.
	 */

	private updateOutputResourceResolution(): void {

		const { baseWidth, baseHeight, scaledPixelRatio } = this.resolution;

		for(const resource of this.out.buffers.values()) {

			resource.resolution.pixelRatio = scaledPixelRatio;
			resource.resolution.setBaseSize(baseWidth, baseHeight);

		}

	}

	/**
	 * Dispatches a `change` event.
	 */

	protected setChanged(): void {

		this.dispatchEvent({ type: "change" });

	}

	// #region Resource Management

	/**
	 * Adds all output resources of a given producer to this pass.
	 *
	 * @remarks Alias for {@link Input.add|in.add}.
	 * @see {@link Input.remove|in.remove} for removing all resources of a specific pass.
	 * @param producer - The producer task.
	 */

	read(producer: RenderTask): void {

		this.in.add(producer.out);

	}

	/**
	 * Sets the default output buffer.
	 *
	 * @throws If the given resource belongs to another output.
	 * @param value - A render target resource or its options. Defaults to a configuration suited for fullscreen passes.
	 * @return The render target resource.
	 */

	protected setDefaultBuffer(value?: RenderTargetResource | RenderTargetDescriptorOptions): RenderTargetResource {

		return this.out.setDefaultBuffer(value);

	}

	/**
	 * Creates a new default output buffer.
	 *
	 * @param value - Render target options. Defaults to a configuration suited for fullscreen passes.
	 * @return The render target resource.
	 */

	protected createDefaultBuffer(value?: RenderTargetDescriptorOptions): RenderTargetResource {

		return this.setDefaultBuffer(value);

	}

	/**
	 * Removes the default output buffer.
	 *
	 * @return Whether the default buffer was removed.
	 */

	protected deleteDefaultOutputBuffer(): boolean {

		return this.out.deleteDefaultBuffer();

	}

	/**
	 * Defines an output render target resource.
	 *
	 * Falls back to a default render target descriptor that is suitable for fullscreen passes if none is provided.
	 *
	 * @throws If the given resource belongs to another output.
	 * @param key - The key of the buffer.
	 * @param value - A render target resource or its options.
	 * @return The render target resource.
	 */

	protected setBuffer(key: string, value?: RenderTargetResource | RenderTargetDescriptorOptions): RenderTargetResource {

		return this.out.setBuffer(key, value);

	}

	/**
	 * Removes the specified output buffer.
	 *
	 * @param key - The key of the buffer.
	 * @return Whether the buffer was removed.
	 */

	protected deleteBuffer(key: string): boolean {

		return this.out.deleteBuffer(key);

	}

	/**
	 * Removes all output buffers.
	 */

	protected clearBuffers(): void {

		this.out.clearBuffers();

	}

	// #endregion

	/**
	 * Applies the viewport of this pass to the given render target.
	 *
	 * Note: viewport/scissor on render targets use absolute pixels whereas the renderer expects logical pixels.
	 */

	protected applyViewport(renderTarget: WebGLRenderTarget | WebGLRenderTarget<Texture[]> | null = null): void {

		const renderer = this.renderer;

		if(renderer === null) {

			return;

		}

		const viewport = this.viewport;

		if(viewport.enabled) {

			if(renderTarget !== null) {

				renderTarget.viewport.copy(viewport);

			} else {

				renderer.setViewport(viewport.x, viewport.y, viewport.z, viewport.w);

			}

		} else {

			if(renderTarget !== null) {

				const { width, height } = renderTarget;
				renderTarget.viewport.set(0, 0, width, height);

			} else {

				const { width, height } = renderer.getSize(v);
				renderer.setViewport(0, 0, width, height);

			}

		}

	}

	/**
	 * Applies the scissor region of this pass to the given render target.
	 *
	 * Note: viewport/scissor on render targets use absolute pixels whereas the renderer expects logical pixels.
	 */

	protected applyScissor(renderTarget: WebGLRenderTarget | WebGLRenderTarget<Texture[]> | null = null): void {

		const renderer = this.renderer;

		if(renderer === null) {

			return;

		}

		const scissor = this.scissor;

		if(scissor.enabled) {

			if(renderTarget !== null) {

				renderTarget.scissor.copy(scissor);
				renderTarget.scissorTest = true;

			} else {

				renderer.setScissor(scissor.x, scissor.y, scissor.z, scissor.w);
				renderer.setScissorTest(true);

			}

		} else {

			if(renderTarget !== null) {

				const { width, height } = renderTarget;
				renderTarget.scissor.set(0, 0, width, height);
				renderTarget.scissorTest = false;

			} else if(renderer.getScissorTest()) {

				const { width, height } = renderer.getSize(v);
				renderer.setScissor(0, 0, width, height);
				renderer.setScissorTest(false);

			}

		}

	}

	/**
	 * Sets the active render target.
	 *
	 * This method also calls {@link applyViewport} and {@link applyScissor}.
	 *
	 * @param renderTarget - A render target. Use `null` to render to the canvas.
	 * @param activeCubeFace - The active cube side (PX 0, NX 1, PY 2, NY 3, PZ 4, NZ 5) of `WebGLCubeRenderTarget`.
	 * @param activeMipmapLevel - Specifies the active mipmap level.
	 */

	protected setRenderTarget(renderTarget: WebGLRenderTarget | WebGLRenderTarget<Texture[]> | null = null,
		activeCubeFace?: number, activeMipmapLevel?: number): void {

		// Viewport and scissor need to be set before setting the render target.
		this.applyViewport(renderTarget);
		this.applyScissor(renderTarget);
		this.renderer?.setRenderTarget(renderTarget, activeCubeFace, activeMipmapLevel);

	}

	/**
	 * Renders the subpasses in the order in which they were added.
	 */

	protected renderSubpasses(): void {

		for(const pass of this.subpasses) {

			if(pass.enabled) {

				pass.render();

			}

		}

	}

	/**
	 * Renders the fullscreen material to the current render target.
	 *
	 * @throws If no fullscreen material has been set.
	 */

	protected renderFullscreen(): void {

		if(this.fullscreenRenderOperation === null) {

			throw new Error("No fullscreen material has been set");

		}

		this.fullscreenRenderOperation.execute();

	}

	async compile(): Promise<void> {

		if(this.renderer === null) {

			return;

		}

		const promises: Promise<void>[] = [];

		if(this.fullscreenRenderOperation !== null) {

			promises.push(this.fullscreenRenderOperation.compile());

		}

		for(const operation of this.operations) {

			promises.push(operation.compile());

		}

		for(const pass of this.subpasses) {

			promises.push(pass.compile());

		}

		await Promise.all(promises);

	}

	abstract render(): void;

	execute(): void {

		if(this.enabled) {

			this.render();

		}

	}

	dispose(): void {

		this.fullscreenRenderOperation?.dispose();

		for(const operation of this.operations) {

			operation.dispose();

		}

		for(const disposable of this.disposables) {

			disposable.dispose();

		}

		for(const material of this.materials) {

			material.dispose();

		}

		for(const pass of this.subpasses) {

			pass.dispose();

		}

	}

}
