import {
	DepthStencilFormat,
	DepthTexture,
	FloatType,
	LinearFilter,
	SRGBColorSpace,
	UnsignedByteType,
	UnsignedInt248Type,
	Vector2,
	WebGLRenderTarget
} from "three";

import { CopyMaterial } from "../materials/CopyMaterial.js";
import { ClearMaskPass } from "../passes/ClearMaskPass.js";
import { MaskPass } from "../passes/MaskPass.js";
import { Pass } from "../passes/Pass.js";
import { ShaderPass } from "../passes/ShaderPass.js";
import { getSafeSamples } from "../utils/compatibility/webgl2.js";
import { Timer } from "./Timer.js"; // TODO Replace with Timer from three, requires r179.

/**
 * The EffectComposer may be used in place of a normal WebGLRenderer.
 *
 * The auto clear behaviour of the provided renderer will be disabled to prevent unnecessary clear operations.
 *
 * It is common practice to use a {@link RenderPass} as the first pass to automatically clear the buffers and render a
 * scene for further processing.
 *
 * @implements {Resizable}
 * @implements {Disposable}
 */

export class EffectComposer {

	/**
	 * Constructs a new effect composer.
	 *
	 * @param {WebGLRenderer} renderer - The renderer that should be used.
	 * @param {Object} [options] - The options.
	 * @param {Boolean} [options.depthBuffer=true] - Whether the main render targets should have a depth buffer.
	 * @param {Boolean} [options.stencilBuffer=false] - Whether the main render targets should have a stencil buffer.
	 * @param {Number} [options.multisampling=0] - The number of samples used for multisample antialiasing. Requires WebGL 2.
	 * @param {TextureDataType} [options.frameBufferType=UnsignedByteType] - The type of the internal frame buffers. It's recommended to use HalfFloatType if possible.
	 */

	constructor(renderer = null, {
		depthBuffer = true,
		stencilBuffer = false,
		multisampling = 0,
		frameBufferType = UnsignedByteType
	} = {}) {

		/**
		 * The renderer.
		 *
		 * @type {WebGLRenderer}
		 * @private
		 */

		this.renderer = null;

		/**
		 * The input buffer.
		 *
		 * Two identical buffers are used to avoid reading from and writing to the same render target.
		 *
		 * @type {WebGLRenderTarget}
		 * @private
		 */

		this.inputBuffer = this.createBuffer(depthBuffer, stencilBuffer, frameBufferType, multisampling);

		/**
		 * The output buffer.
		 *
		 * @type {WebGLRenderTarget}
		 * @private
		 */

		this.outputBuffer = this.inputBuffer.clone();

		/**
		 * A copy pass used for copying masked scenes.
		 *
		 * @type {ShaderPass}
		 * @private
		 */

		this.copyPass = new ShaderPass(new CopyMaterial());

		/**
		 * A render target that holds a stable copy of the scene depth.
		 *
		 * The scene depth needs to be copied to avoid feedback loops and undefined behavior that can happen when the same
		 * depth attachment is used on both the input and output buffers.
		 *
		 * @type {WebGLRenderTarget}
		 * @private
		 */

		this.depthRenderTarget = null;

		/**
		 * The passes.
		 *
		 * @type {Pass[]}
		 * @private
		 */

		this.passes = [];

		/**
		 * A timer.
		 *
		 * @type {Timer}
		 * @private
		 */

		this.timer = new Timer();

		/**
		 * Determines whether the last pass automatically renders to screen.
		 *
		 * @type {Boolean}
		 */

		this.autoRenderToScreen = true;

		this.setRenderer(renderer);

	}

	/**
	 * A stable depth texture to be used by depth-aware passes.
	 *
	 * @type {DepthTexture}
	 * @private
	 */

	get stableDepthTexture() {

		return (this.depthRenderTarget === null) ? null : this.depthRenderTarget.depthTexture;

	}

	/**
	 * The current amount of samples used for multisample anti-aliasing.
	 *
	 * @type {Number}
	 */

	get multisampling() {

		return this.inputBuffer.samples;

	}

	/**
	 * Sets the amount of MSAA samples.
	 *
	 * Requires WebGL 2. Set to zero to disable multisampling.
	 *
	 * @type {Number}
	 */

	set multisampling(value) {

		const samples = (this.renderer === null) ? value : getSafeSamples(this.renderer, value);

		if(this.multisampling === samples) {

			return;

		}

		this.inputBuffer.samples = samples;
		this.outputBuffer.samples = samples;
		this.inputBuffer.dispose();
		this.outputBuffer.dispose();

	}

	/**
	 * Returns the internal timer.
	 *
	 * @return {Timer} The timer.
	 */

	getTimer() {

		return this.timer;

	}

	/**
	 * Returns the renderer.
	 *
	 * @return {WebGLRenderer} The renderer.
	 */

	getRenderer() {

		return this.renderer;

	}

	/**
	 * Sets the renderer.
	 *
	 * @param {WebGLRenderer} renderer - The renderer.
	 */

	setRenderer(renderer) {

		this.renderer = renderer;

		if(renderer !== null) {

			const size = renderer.getSize(new Vector2());
			const alpha = renderer.getContext().getContextAttributes().alpha;
			const frameBufferType = this.inputBuffer.texture.type;

			if(frameBufferType === UnsignedByteType && renderer.outputColorSpace === SRGBColorSpace) {

				this.inputBuffer.texture.colorSpace = SRGBColorSpace;
				this.outputBuffer.texture.colorSpace = SRGBColorSpace;

				this.inputBuffer.dispose();
				this.outputBuffer.dispose();

			}

			// Recheck multisampling fallback.
			const samples = this.multisampling;
			this.multisampling = samples;

			renderer.autoClear = false;
			this.setSize(size.width, size.height);
			this.copyPass.initialize(renderer, alpha, frameBufferType);

			for(const pass of this.passes) {

				pass.initialize(renderer, alpha, frameBufferType);

			}

		}

	}

	/**
	 * Replaces the current renderer with the given one.
	 *
	 * The auto clear mechanism of the provided renderer will be disabled. If the new render size differs from the
	 * previous one, all passes will be updated.
	 *
	 * By default, the DOM element of the current renderer will automatically be removed from its parent node and the DOM
	 * element of the new renderer will take its place.
	 *
	 * @deprecated Use setRenderer instead.
	 * @param {WebGLRenderer} renderer - The new renderer.
	 * @param {Boolean} updateDOM - Indicates whether the old canvas should be replaced by the new one in the DOM.
	 * @return {WebGLRenderer} The old renderer.
	 */

	replaceRenderer(renderer, updateDOM = true) {

		const oldRenderer = this.renderer;
		const parent = oldRenderer.domElement.parentNode;

		this.setRenderer(renderer);

		if(updateDOM && parent !== null) {

			parent.removeChild(oldRenderer.domElement);
			parent.appendChild(renderer.domElement);

		}

		return oldRenderer;

	}

	/**
	 * Creates a depth texture attachment that will be provided to all passes.
	 *
	 * To prevent errors or incorrect behavior when the same depth buffer is attached to the input and output buffers,
	 * a separate stable depth target is created alongside the ping-pong buffers. All passes receive the stable target's
	 * depth texture, which is never used as a render output and therefore cannot create a feedback loop.  The stable
	 * texture is populated each frame via blitFramebuffer immediately before the first buffer swap.
	 *
	 * @private
	 */

	createDepthTexture() {

		const inputDepthTexture = new DepthTexture();
		inputDepthTexture.name = "EffectComposer.InputDepth";

		if(this.inputBuffer.stencilBuffer) {

			inputDepthTexture.format = DepthStencilFormat;
			inputDepthTexture.type = UnsignedInt248Type;

		} else {

			inputDepthTexture.type = FloatType;

		}

		const outputDepthTexture = new DepthTexture();
		outputDepthTexture.format = inputDepthTexture.format;
		outputDepthTexture.type = inputDepthTexture.type;
		outputDepthTexture.name = "EffectComposer.OutputDepth";

		const stableDepthTexture = new DepthTexture();
		stableDepthTexture.format = inputDepthTexture.format;
		stableDepthTexture.type = inputDepthTexture.type;
		stableDepthTexture.name = "EffectComposer.StableDepth";

		this.inputBuffer.depthTexture = inputDepthTexture;
		this.outputBuffer.depthTexture = outputDepthTexture;

		// Force rebuild renderbuffers.
		this.inputBuffer.dispose();
		this.outputBuffer.dispose();

		const { width, height } = this.inputBuffer;

		this.depthRenderTarget = new WebGLRenderTarget(width, height, {
			depthBuffer: true,
			stencilBuffer: this.inputBuffer.stencilBuffer,
			depthTexture: stableDepthTexture
		});

	}

	/**
	 * Copies the depth buffer from the src render target into the stable depth target.
	 *
	 * @private
	 * @param {WebGLRenderTarget} renderTarget - The render target whose depth buffer should be copied.
	 */

	blitDepthBuffer(renderTarget) {

		const renderer = this.renderer;
		const depthRenderTarget = this.depthRenderTarget;
		const props = renderer.properties;
		const gl = renderer.getContext();

		renderer.setRenderTarget(depthRenderTarget);

		// eslint-disable-next-line no-underscore-dangle
		const srcFBO = props.get(renderTarget).__webglFramebuffer;
		// eslint-disable-next-line no-underscore-dangle
		const dstFBO = props.get(depthRenderTarget).__webglFramebuffer;

		const blitMask = renderTarget.stencilBuffer ?
			(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT) :
			gl.DEPTH_BUFFER_BIT;

		gl.bindFramebuffer(gl.READ_FRAMEBUFFER, srcFBO);
		gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dstFBO);

		gl.blitFramebuffer(
			0, 0, renderTarget.width, renderTarget.height,
			0, 0, depthRenderTarget.width, depthRenderTarget.height,
			blitMask, gl.NEAREST
		);

		gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
		gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);

		renderer.setRenderTarget(null);

	}

	/**
	 * Deletes the current depth texture.
	 *
	 * @private
	 */

	deleteDepthTexture() {

		const stableDepthTexture = this.stableDepthTexture;

		for(const pass of this.passes) {

			// Don't remove foreign depth textures.
			if(pass.getDepthTexture() === stableDepthTexture) {

				pass.setDepthTexture(null);

			}

		}

		if(this.depthRenderTarget !== null) {

			this.depthRenderTarget.dispose();
			this.depthRenderTarget = null;

		}

		if(this.inputBuffer.depthTexture !== null) {

			this.inputBuffer.depthTexture.dispose();
			this.inputBuffer.depthTexture = null;

		}

		if(this.outputBuffer.depthTexture !== null) {

			this.outputBuffer.depthTexture.dispose();
			this.outputBuffer.depthTexture = null;

		}

	}

	/**
	 * Creates a new render target.
	 *
	 * @private
	 * @param {Boolean} depthBuffer - Whether the render target should have a depth buffer.
	 * @param {Boolean} stencilBuffer - Whether the render target should have a stencil buffer.
	 * @param {Number} type - The frame buffer type.
	 * @param {Number} multisampling - The number of samples to use for antialiasing.
	 * @return {WebGLRenderTarget} A new render target that equals the renderer's canvas.
	 */

	createBuffer(depthBuffer, stencilBuffer, type, multisampling) {

		const renderer = this.renderer;
		const size = (renderer === null) ? new Vector2() : renderer.getDrawingBufferSize(new Vector2());

		const renderTarget = new WebGLRenderTarget(size.width, size.height, {
			minFilter: LinearFilter,
			magFilter: LinearFilter,
			samples: multisampling,
			stencilBuffer,
			depthBuffer,
			type
		});

		if(type === UnsignedByteType && renderer !== null && renderer.outputColorSpace === SRGBColorSpace) {

			renderTarget.texture.colorSpace = SRGBColorSpace;

		}

		renderTarget.texture.name = "EffectComposer.Buffer";
		renderTarget.texture.generateMipmaps = false;

		return renderTarget;

	}

	/**
	 * Can be used to change the main scene for all registered passes and effects.
	 *
	 * @param {Scene} scene - The scene.
	 */

	setMainScene(scene) {

		for(const pass of this.passes) {

			pass.mainScene = scene;

		}

	}

	/**
	 * Can be used to change the main camera for all registered passes and effects.
	 *
	 * @param {Camera} camera - The camera.
	 */

	setMainCamera(camera) {

		for(const pass of this.passes) {

			pass.mainCamera = camera;

		}

	}

	/**
	 * Adds a pass, optionally at a specific index.
	 *
	 * @param {Pass} pass - A new pass.
	 * @param {Number} [index] - An index at which the pass should be inserted.
	 */

	addPass(pass, index) {

		const passes = this.passes;
		const renderer = this.renderer;

		const drawingBufferSize = renderer.getDrawingBufferSize(new Vector2());
		const alpha = renderer.getContext().getContextAttributes().alpha;
		const frameBufferType = this.inputBuffer.texture.type;

		pass.renderer = renderer;
		pass.setSize(drawingBufferSize.width, drawingBufferSize.height);
		pass.initialize(renderer, alpha, frameBufferType);

		if(this.autoRenderToScreen) {

			if(passes.length > 0) {

				passes[passes.length - 1].renderToScreen = false;

			}

			if(pass.renderToScreen) {

				this.autoRenderToScreen = false;

			}

		}

		if(index !== undefined) {

			passes.splice(index, 0, pass);

		} else {

			passes.push(pass);

		}

		if(this.autoRenderToScreen) {

			passes[passes.length - 1].renderToScreen = true;

		}

		if(pass.needsDepthTexture || this.depthRenderTarget !== null) {

			if(this.depthRenderTarget === null) {

				this.createDepthTexture();

				for(const existingPass of passes) {

					existingPass.setDepthTexture(this.stableDepthTexture);

				}

			} else {

				pass.setDepthTexture(this.stableDepthTexture);

			}

		}

	}

	/**
	 * Removes a pass.
	 *
	 * @param {Pass} pass - The pass.
	 */

	removePass(pass) {

		const passes = this.passes;
		const index = passes.indexOf(pass);
		const exists = (index !== -1);
		const removed = exists && (passes.splice(index, 1).length > 0);

		if(removed) {

			const stableDepthTexture = this.stableDepthTexture;

			if(stableDepthTexture !== null) {

				// Check if the depth texture is still required.
				const reducer = (a, b) => (a || b.needsDepthTexture);
				const depthTextureRequired = passes.reduce(reducer, false);

				if(!depthTextureRequired) {

					// Don't remove foreign depth textures.
					if(pass.getDepthTexture() === stableDepthTexture) {

						pass.setDepthTexture(null);

					}

					this.deleteDepthTexture();

				}

			}

			if(this.autoRenderToScreen) {

				// Check if the removed pass was the last one.
				if(index === passes.length) {

					pass.renderToScreen = false;

					if(passes.length > 0) {

						passes[passes.length - 1].renderToScreen = true;

					}

				}

			}

		}

	}

	/**
	 * Removes all passes.
	 */

	removeAllPasses() {

		const passes = this.passes;

		this.deleteDepthTexture();

		if(passes.length > 0) {

			if(this.autoRenderToScreen) {

				passes[passes.length - 1].renderToScreen = false;

			}

			this.passes = [];

		}

	}

	/**
	 * Renders all enabled passes in the order in which they were added.
	 *
	 * @param {Number} [deltaTime] - The time since the last frame in seconds.
	 */

	render(deltaTime) {

		const renderer = this.renderer;
		const copyPass = this.copyPass;

		let inputBuffer = this.inputBuffer;
		let outputBuffer = this.outputBuffer;
		let buffer;

		let stencilTest = false;

		if(deltaTime === undefined) {

			this.timer.update();
			deltaTime = this.timer.getDelta();

		}

		for(const pass of this.passes) {

			if(!pass.enabled) {

				continue;

			}

			pass.render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest);

			if(pass.needsDepthBlit) {

				// Copy depth to the stable depth texture.
				if(this.depthRenderTarget !== null) {

					this.blitDepthBuffer(inputBuffer);

				}

			}

			if(pass.needsSwap) {

				if(stencilTest) {

					copyPass.renderToScreen = pass.renderToScreen;
					const context = renderer.getContext();
					const stencil = renderer.state.buffers.stencil;

					// Preserve the unaffected pixels.
					stencil.setFunc(context.NOTEQUAL, 1, 0xffffffff);
					copyPass.render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest);
					stencil.setFunc(context.EQUAL, 1, 0xffffffff);

				}

				buffer = inputBuffer;
				inputBuffer = outputBuffer;
				outputBuffer = buffer;

			}

			if(pass instanceof MaskPass) {

				stencilTest = true;

			} else if(pass instanceof ClearMaskPass) {

				stencilTest = false;

			}

		}

	}

	/**
	 * Sets the size of the buffers, passes and the renderer.
	 *
	 * @param {Number} width - The width.
	 * @param {Number} height - The height.
	 * @param {Boolean} [updateStyle] - Determines whether the style of the canvas should be updated.
	 */

	setSize(width, height, updateStyle) {

		const renderer = this.renderer;
		const currentSize = renderer.getSize(new Vector2());

		if(width === undefined || height === undefined) {

			width = currentSize.width;
			height = currentSize.height;

		}

		if(currentSize.width !== width || currentSize.height !== height) {

			// Update the logical render size.
			renderer.setSize(width, height, updateStyle);

		}

		// The drawing buffer size takes the device pixel ratio into account.
		const drawingBufferSize = renderer.getDrawingBufferSize(new Vector2());
		this.inputBuffer.setSize(drawingBufferSize.width, drawingBufferSize.height);
		this.outputBuffer.setSize(drawingBufferSize.width, drawingBufferSize.height);

		if(this.depthRenderTarget !== null) {

			this.depthRenderTarget.setSize(drawingBufferSize.width, drawingBufferSize.height);

		}

		for(const pass of this.passes) {

			pass.setSize(drawingBufferSize.width, drawingBufferSize.height);

		}

	}

	/**
	 * Resets this composer by deleting all passes and creating new buffers.
	 */

	reset() {

		this.dispose();
		this.autoRenderToScreen = true;

	}

	/**
	 * Disposes this composer and all passes.
	 */

	dispose() {

		for(const pass of this.passes) {

			pass.dispose();

		}

		this.deleteDepthTexture();
		this.inputBuffer.dispose();
		this.outputBuffer.dispose();
		this.copyPass.dispose();
		this.timer.dispose();
		this.passes = [];

		Pass.fullscreenGeometry.dispose();

	}

}
