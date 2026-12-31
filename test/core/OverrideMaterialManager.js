import test from "ava";
import { ShaderMaterial, Texture, Uniform } from "three";
import { OverrideMaterialManager, RenderPass } from "postprocessing";

test("can be instantiated and disposed", t => {

	const object = new OverrideMaterialManager();
	object.dispose();

	t.pass();

});

test("has a workaround that can be enabled and disabled", t => {

	OverrideMaterialManager.workaroundEnabled = true;
	t.is(OverrideMaterialManager.workaroundEnabled, true);

	OverrideMaterialManager.workaroundEnabled = false;
	t.is(OverrideMaterialManager.workaroundEnabled, false);

});

test("supports shader materials with empty uniforms", t => {

	const texture = new Texture();
	texture.isRenderTargetTexture = true;

	const material = new ShaderMaterial({
		uniforms: {
			a: new Uniform(null),
			b: new Uniform(),
			c: new Uniform(texture)
		}
	});

	const object = new RenderPass(null, null, material);
	t.is(object.overrideMaterial, material);
	t.is(material.uniforms.a.value, null);
	t.is(material.uniforms.b.value, undefined);
	t.is(material.uniforms.c.value, texture);
	object.dispose();

});
