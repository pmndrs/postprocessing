import test from "ava";
import { DepthTexture, SRGBColorSpace } from "three";
import { BlendFunction, DepthEffect, EffectComposer, EffectPass, ShaderPass } from "postprocessing";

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
