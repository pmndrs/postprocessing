import { BaseEvent, EventDispatcher } from "three";
import { isHighPrecision } from "../../utils/functions/texture.js";
import { ObservableMap } from "../../utils/ObservableMap.js";
import { BaseEventMap } from "../BaseEventMap.js";
import { RenderTargetDescriptorOptions } from "./RenderTargetDescriptor.js";
import { RenderTargetResource } from "./RenderTargetResource.js";
import { ShaderDataResource } from "./ShaderDataResource.js";
import { TextureResource } from "./TextureResource.js";

/**
 * Output events.
 *
 * @category IO
 */

export interface OutputEventMap extends BaseEventMap {

	/**
	 * Triggers when the output render targets have changed.
	 *
	 * @event
	 */

	rendertargetchange: BaseEvent<"rendertargetchange">;

	/**
	 * Triggers when the output shader data has changed.
	 *
	 * @event
	 */

	shaderdatachange: BaseEvent<"shaderdatachange">;

}

/**
 * Output resources.
 *
 * @category IO
 */

export class Output extends EventDispatcher<OutputEventMap> {

	/**
	 * Identifies the default output buffer in the {@link buffers} collection.
	 */

	static readonly BUFFER_DEFAULT = "default";

	/**
	 * @see {@link buffers}
	 */

	private readonly renderTargets: ObservableMap<string, RenderTargetResource>;

	/**
	 * Output shader data.
	 */

	readonly shaderData: ShaderDataResource;

	/**
	 * Constructs new output resources.
	 */

	constructor() {

		super();

		const renderTargets = new ObservableMap<string, RenderTargetResource>();
		const renderTargetListener = () => {

			this.dispatchEvent({ type: "rendertargetchange" });
			this.dispatchEvent({ type: "change" });

		};

		renderTargets.addEventListener("change", renderTargetListener);
		renderTargets.addEventListener("add", (e) => e.value.addEventListener("change", renderTargetListener));
		renderTargets.addEventListener("delete", (e) => e.value.removeEventListener("change", renderTargetListener));
		renderTargets.addEventListener("clear", (e) => {

			for(const value of e.target.values()) {

				value.removeEventListener("change", renderTargetListener);

			}

		});

		const shaderData = new ShaderDataResource();
		shaderData.addEventListener("change", () => {

			this.dispatchEvent({ type: "shaderdatachange" });
			this.dispatchEvent({ type: "change" });

		});

		this.renderTargets = renderTargets;
		this.shaderData = shaderData;

	}

	/**
	 * Output render targets, organized by name.
	 */

	get buffers(): ReadonlyMap<string, RenderTargetResource> {

		return this.renderTargets;

	}

	/**
	 * Indicates whether the default buffer uses high precision.
	 */

	get frameBufferPrecisionHigh(): boolean {

		// Assuming index 0 is the main color attachment if this is a G-Buffer.
		return isHighPrecision(this.defaultBuffer?.descriptor.texture.values.type);

	}

	/**
	 * The default output buffer, or `undefined` if there is none.
	 */

	get defaultBuffer(): RenderTargetResource | undefined {

		return this.renderTargets.get(Output.BUFFER_DEFAULT);

	}

	/**
	 * Returns all texture resources of the current render target resources.
	 *
	 * @return An iterator over the render target textures.
	 */

	*textures(): IterableIterator<[string, TextureResource]> {

		for(const renderTarget of this.renderTargets.values()) {

			yield* renderTarget.textures;

		}

	}

	// #region Internal

	/**
	 * Sets the default buffer.
	 *
	 * @throws If the given resource belongs to another output.
	 * @param value - A render target resource or its options. Defaults to a configuration suited for fullscreen passes.
	 * @return The render target resource.
	 * @internal
	 */

	setDefaultBuffer(value?: RenderTargetResource | RenderTargetDescriptorOptions): RenderTargetResource {

		return this.setBuffer(Output.BUFFER_DEFAULT, value);

	}

	/**
	 * Removes the default buffer.
	 *
	 * @return Whether the default buffer was removed.
	 * @internal
	 */

	deleteDefaultBuffer(): boolean {

		return this.deleteBuffer(Output.BUFFER_DEFAULT);

	}

	/**
	 * Defines a render target resource.
	 *
	 * Falls back to a default render target descriptor that is suitable for fullscreen passes if none is provided.
	 *
	 * @throws If the given resource belongs to another output.
	 * @param key - The key of the buffer.
	 * @param value - A render target resource or its options.
	 * @return The render target resource.
	 * @internal
	 */

	setBuffer(key: string, value?: RenderTargetResource | RenderTargetDescriptorOptions): RenderTargetResource {

		const resource = (value instanceof RenderTargetResource) ? value : new RenderTargetResource(value);

		if(resource.owner !== null && resource.owner !== this) {

			throw new Error(`The given resource for the key "${key}" is already owned by another output`);

		}

		const previous = this.renderTargets.get(key);

		if(previous !== resource) {

			if(previous !== undefined) {

				previous.owner = null;

			}

			resource.owner = this;
			this.renderTargets.set(key, resource);

		}

		return resource;

	}

	/**
	 * Removes the specified buffer.
	 *
	 * @param key - The key of the buffer.
	 * @return Whether the buffer was removed.
	 * @internal
	 */

	deleteBuffer(key: string): boolean {

		if(this.renderTargets.has(key)) {

			this.renderTargets.get(key)!.owner = null;

		}

		return this.renderTargets.delete(key);

	}

	/**
	 * Removes all output buffers.
	 *
	 * @internal
	 */

	clearBuffers(): void {

		for(const resource of this.renderTargets.values()) {

			resource.owner = null;

		}

		this.renderTargets.clear();

	}

	// #endregion

}
