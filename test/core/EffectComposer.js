import test from "ava";
import { DepthTexture, HalfFloatType, SRGBColorSpace } from "three";
import {
	BlendFunction,
	ClearMaskPass,
	CopyMaterial,
	DepthEffect,
	EffectComposer,
	EffectPass,
	MaskPass,
	ShaderPass
} from "postprocessing";

function createRenderer() {

	return {
		autoClear: true,
		capabilities: {},
		domElement: {},
		outputColorSpace: SRGBColorSpace,
		getContext: () => ({ getContextAttributes: () => ({ alpha: false }), getExtension: () => null }),
		getDrawingBufferSize: (size) => size.set(16, 16),
		getSize: (size) => size.set(16, 16)
	};

}

test("can be instantiated and disposed", t => {

	const object = new EffectComposer();
	object.dispose();

	t.pass();

});

test("keeps the depth texture when an effect pass that uses it is recompiled", t => {

	const composer = new EffectComposer(createRenderer());
	const effect = new DepthEffect();
	const effectPass = new EffectPass(null, effect);
	const otherPass = new ShaderPass(null);

	composer.addPass(effectPass);
	composer.addPass(otherPass);

	const depthTexture = effectPass.getDepthTexture();
	t.truthy(depthTexture);

	// Changing the blend function recompiles the effect pass.
	effect.blendMode.blendFunction = BlendFunction.ADD;
	composer.removePass(otherPass);

	t.is(effectPass.getDepthTexture(), depthTexture);

	composer.removePass(effectPass);

	t.is(effectPass.getDepthTexture(), null);

	composer.dispose();

});

test("keeps the depth texture when the renderer is changed", t => {

	const composer = new EffectComposer(createRenderer());
	const effectPass = new EffectPass(null, new DepthEffect());
	const otherPass = new ShaderPass(null);

	composer.addPass(effectPass);
	composer.addPass(otherPass);

	const depthTexture = effectPass.getDepthTexture();
	t.truthy(depthTexture);

	composer.setRenderer(createRenderer());
	composer.removePass(otherPass);

	t.is(effectPass.getDepthTexture(), depthTexture);

	composer.dispose();

});

test("does not replace a custom depth texture", t => {

	const composer = new EffectComposer(createRenderer());
	const effectPass = new EffectPass(null, new DepthEffect());
	const depthTexture = new DepthTexture(16, 16);

	effectPass.setDepthTexture(depthTexture);
	composer.addPass(effectPass);
	effectPass.recompile();

	t.false(effectPass.needsDepthTexture);
	t.is(effectPass.getDepthTexture(), depthTexture);

	composer.dispose();

});

test("copies the pixels outside of a mask to the half-float output buffer", t => {

	const NOTEQUAL = 517;
	const draws = [];
	let renderTarget = null;
	let stencilFunc = null;

	const noop = () => {};
	const buffer = { setMask: noop, setLocked: noop };
	const stencil = { ...buffer, setTest: noop, setOp: noop, setClear: noop, setFunc: (func) => (stencilFunc = func) };

	const renderer = {
		...createRenderer(),
		state: { buffers: { color: buffer, depth: buffer, stencil } },
		clear: noop,
		getClearAlpha: () => 1,
		getContext: () => ({ NOTEQUAL, getContextAttributes: () => ({ alpha: false }) }),
		setRenderTarget: (value) => (renderTarget = value),
		render: (scene) => draws.push({ scene, renderTarget, stencilFunc })
	};

	const composer = new EffectComposer(renderer, { stencilBuffer: true, frameBufferType: HalfFloatType });
	const { inputBuffer, outputBuffer } = composer;

	composer.addPass(new MaskPass(null, null));
	composer.addPass(new ShaderPass(new CopyMaterial()));
	composer.addPass(new ClearMaskPass());
	composer.addPass(new ShaderPass(new CopyMaterial()));
	composer.render(0);

	const copies = draws.filter((x) => x.stencilFunc === NOTEQUAL);

	t.is(copies.length, 1);
	t.is(copies[0].renderTarget, outputBuffer);
	const material = copies[0].scene.children[0].material;
	t.is(material.inputBuffer, inputBuffer.texture);
	t.is(material.defines.FRAMEBUFFER_PRECISION_HIGH, "1");

	composer.dispose();

});
