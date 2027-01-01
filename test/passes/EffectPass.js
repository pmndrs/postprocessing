import test from "ava";
import { Uniform, Vector2 } from "three";
import { Effect, EffectPass, TextureEffect } from "postprocessing";

test("can be created and destroyed", t => {

	const object = new EffectPass(null);
	object.dispose();

	t.pass();

});

test("can create a compound shader material", t => {

	t.truthy(new EffectPass(null, new TextureEffect()));

});

test("prefixes names at any position in macro values", t => {

	const fragmentShader = `void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
		outputColor = inputColor * A * B * C;
	}`;

	const effect = new Effect("TestEffect", fragmentShader, {
		defines: new Map([
			["BASE", "0.5"],
			["A", "BASE * 2.0"],
			["B", "2.0 * BASE"],
			["C", "offset.x * 2.0"]
		]),
		uniforms: new Map([
			["offset", new Uniform(new Vector2())],
			["x", new Uniform(1.0)]
		])
	});

	const pass = new EffectPass(null, effect);
	pass.recompile();

	const defines = pass.fullscreenMaterial.defines;

	t.is(defines.e0A, "e0BASE * 2.0");
	t.is(defines.e0B, "2.0 * e0BASE");
	t.is(defines.e0C, "e0Offset.x * 2.0");

});
