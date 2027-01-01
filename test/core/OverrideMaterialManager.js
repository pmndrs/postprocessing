import test from "ava";
import { Mesh, MeshBasicMaterial, MeshNormalMaterial, Scene, ShaderMaterial, Texture, Uniform } from "three";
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

test("doesn't replace invisible materials", t => {

	t.plan(4);

	const visibleMesh = new Mesh(undefined, new MeshBasicMaterial());
	const invisibleMesh = new Mesh(undefined, new MeshBasicMaterial({ visible: false }));
	const { material: visibleMaterial } = visibleMesh;
	const { material: invisibleMaterial } = invisibleMesh;

	const scene = new Scene();
	scene.add(visibleMesh, invisibleMesh);

	const renderer = {
		shadowMap: {},
		render() {

			t.true(visibleMesh.material instanceof MeshNormalMaterial);
			t.is(invisibleMesh.material, invisibleMaterial);

		}
	};

	const object = new OverrideMaterialManager(new MeshNormalMaterial());

	OverrideMaterialManager.workaroundEnabled = true;
	object.render(renderer, scene, null);
	OverrideMaterialManager.workaroundEnabled = false;

	t.is(visibleMesh.material, visibleMaterial);
	t.is(invisibleMesh.material, invisibleMaterial);
	object.dispose();

});
