import test from "ava";
import { LuminanceMaterial } from "postprocessing";

test("can be created", t => {

	t.truthy(new LuminanceMaterial());

});

test("recompiles when the threshold gets enabled or disabled", t => {

	const object = new LuminanceMaterial();
	object.threshold = 0;
	object.smoothing = 0;
	t.is(object.defines.THRESHOLD, undefined);

	let version = object.version;
	object.threshold = 0.5;
	t.is(object.defines.THRESHOLD, "1");
	t.true(object.version > version);

	version = object.version;
	object.threshold = 0.6;
	t.is(object.version, version);

	object.threshold = 0;
	t.is(object.defines.THRESHOLD, undefined);
	t.true(object.version > version);

	version = object.version;
	object.smoothing = 0.1;
	t.is(object.defines.THRESHOLD, "1");
	t.true(object.version > version);

	version = object.version;
	object.smoothing = 0;
	t.is(object.defines.THRESHOLD, undefined);
	t.true(object.version > version);

	object.dispose();

});
