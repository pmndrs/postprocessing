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

function create3dl(grid) {

	const size = grid.length;
	const lines = [grid.join(" ")];

	for(let r = 0; r < size; ++r) {

		for(let g = 0; g < size; ++g) {

			for(let b = 0; b < size; ++b) {

				lines.push([r, g, b].map((n) => Math.round(n / (size - 1) * 4095)).join(" "));

			}

		}

	}

	return lines.join("\n");

}

test("accepts grid positions that are rounded to integers", t => {

	const loader = new LUT3dlLoader();

	// The common grid for 10-bit input with 17 points ends in 960 1023.
	const grid17 = Array.from({ length: 17 }, (_, i) => Math.min(i * 64, 1023));
	const lut = loader.parse(create3dl(grid17));

	t.is(lut.image.width, 17);
	t.deepEqual([...lut.image.data.slice(-4)], [4095 / 4096, 4095 / 4096, 4095 / 4096, 1]);

	t.is(loader.parse(create3dl([0, 341, 682, 1023])).image.width, 4);
	t.is(loader.parse(create3dl([0, 256, 512, 767, 1023])).image.width, 5);

});

test("rejects unevenly spaced grid positions", t => {

	const loader = new LUT3dlLoader();

	t.throws(() => loader.parse(create3dl([0, 64, 256, 1023])), { message: "Inconsistent grid size" });
	t.throws(() => loader.parse(create3dl([0, 64, 128, 192, 1023])), { message: "Inconsistent grid size" });

});
