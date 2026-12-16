import test from "ava";
import { LoadingManager } from "three";
import { LUT3dlLoader } from "postprocessing";

// Node has fetch but no ProgressEvent, which FileLoader uses to report progress.
globalThis.ProgressEvent ??= class ProgressEvent extends Event {

	constructor(type, init = {}) {

		super(type);
		Object.assign(this, init);

	}

};

const lut3dl = "data:text/plain," + encodeURIComponent([
	"0 1023",
	"0 0 0", "0 0 4095", "0 4095 0", "0 4095 4095",
	"4095 0 0", "4095 0 4095", "4095 4095 0", "4095 4095 4095"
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

	t.truthy(new LUT3dlLoader());

});

test("reports a loaded LUT to the loading manager", async t => {

	const events = [];
	const lut = await new LUT3dlLoader(createManager(events)).loadAsync(lut3dl);

	t.is(lut.image.width, 2);
	t.deepEqual(events, ["start", "load"]);

});

test("rejects and reports invalid LUT data", async t => {

	const events = [];
	const loader = new LUT3dlLoader(createManager(events));

	await t.throwsAsync(loader.loadAsync("data:text/plain,invalid"), { message: "Missing grid information" });
	t.deepEqual(events, ["start", "error", "load"]);

});

test("passes request errors to the error callback", async t => {

	const error = await new Promise((resolve) => {

		// fetch rejects URLs with an unknown scheme without touching the network.
		new LUT3dlLoader().load("unknown:missing.3dl", undefined, undefined, resolve);

	});

	t.true(error instanceof Error);

});
