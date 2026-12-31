import test from "ava";
import { LoadingManager } from "three";
import { LUTCubeLoader } from "postprocessing";

// Node has fetch but no ProgressEvent, which FileLoader uses to report progress.
globalThis.ProgressEvent ??= class ProgressEvent extends Event {

	constructor(type, init = {}) {

		super(type);
		Object.assign(this, init);

	}

};

const cube = "data:text/plain," + encodeURIComponent([
	"LUT_3D_SIZE 2",
	"0 0 0", "1 0 0", "0 1 0", "1 1 0",
	"0 0 1", "1 0 1", "0 1 1", "1 1 1"
].join("\n"));

function createManager(events) {

	const manager = new LoadingManager(
		() => events.push("load"),
		undefined,
		() => events.push("error")
	);

	manager.onStart = () => events.push("start");
	return manager;

}

test("can be created", t => {

	t.truthy(new LUTCubeLoader());

});

test("reports a loaded LUT to the loading manager", async t => {

	const events = [];
	const lut = await new LUTCubeLoader(createManager(events)).loadAsync(cube);

	t.is(lut.image.width, 2);
	t.deepEqual(events, ["start", "load"]);

});

test("rejects and reports invalid LUT data", async t => {

	const events = [];
	const loader = new LUTCubeLoader(createManager(events));

	await t.throwsAsync(loader.loadAsync("data:text/plain,invalid"), { message: "Missing LUT_3D_SIZE information" });
	t.deepEqual(events, ["start", "error", "load"]);

});

test("passes request errors to the error callback", async t => {

	const error = await new Promise((resolve) => {

		// fetch rejects URLs with an unknown scheme without touching the network.
		new LUTCubeLoader().load("unknown:missing.cube", undefined, undefined, resolve);

	});

	t.true(error instanceof Error);

});

test("parses input domains with negative values and exponents", t => {

	const samples = Array(8).fill("0 0 0").join("\n");
	const lut = new LUTCubeLoader().parse([
		"LUT_3D_SIZE 2",
		"DOMAIN_MIN -0.5 -0.25 -1e-1",
		"DOMAIN_MAX 1.5 2 1.6e+1",
		samples
	].join("\n"));

	t.deepEqual(lut.domainMin.toArray(), [-0.5, -0.25, -0.1]);
	t.deepEqual(lut.domainMax.toArray(), [1.5, 2, 16]);

});
