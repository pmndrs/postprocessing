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
