import test from "ava";
import { PerspectiveCamera, Scene } from "three";
import { OutlineEffect } from "postprocessing";

test("can be created and destroyed", t => {

	const object = new OutlineEffect(null, null);
	object.dispose();

	t.pass();

});

test("redraws the mask when its render target changes while nothing is selected", t => {

	let renders = 0;

	const renderer = {
		shadowMap: {},
		getClearAlpha: () => 1,
		getClearColor() {},
		setClearColor() {},
		setRenderTarget() {},
		clear() {},
		render: () => ++renders
	};

	const object = new OutlineEffect(new Scene(), new PerspectiveCamera());
	object.setSize(1, 1);
	object.update(renderer, null, 0);

	renders = 0;
	object.update(renderer, null, 0);
	t.is(renders, 0);

	object.setSize(2, 2);
	object.update(renderer, null, 0);
	t.true(renders > 0);

	renders = 0;
	object.multisampling = 4;
	object.update(renderer, null, 0);
	t.true(renders > 0);
	object.dispose();

});
