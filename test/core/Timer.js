import test from "ava";
import { Timer } from "postprocessing";

test("can be instantiated", t => {

	t.truthy(new Timer());

});

test("uses seconds for fixed steps and scales each step once", t => {

	const timer = new Timer();
	timer.useFixedDelta = true;
	timer.update();

	t.is(timer.delta, timer.fixedDelta);

	timer.reset();
	timer.fixedDelta = 0.02;
	timer.timescale = 0.5;
	timer.update();
	timer.update();

	t.is(timer.delta, 0.01);
	t.is(timer.elapsed, 0.02);
	t.is(timer.fixedDelta, 0.02);

});
