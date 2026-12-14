import test from "ava";
import { DepthMaskMaterial, DepthTestStrategy } from "postprocessing";

test("can be created", t => {

	t.truthy(new DepthMaskMaterial());

});

test("keepFar reflects the max depth strategy as a boolean", t => {

	const object = new DepthMaskMaterial();
	object.keepFar = true;
	t.is(object.maxDepthStrategy, DepthTestStrategy.KEEP_MAX_DEPTH);
	t.true(object.keepFar);

	object.keepFar = false;
	t.is(object.maxDepthStrategy, DepthTestStrategy.DISCARD_MAX_DEPTH);
	t.false(object.keepFar);

	object.maxDepthStrategy = DepthTestStrategy.DEFAULT;
	t.false(object.keepFar);
	object.dispose();

});
