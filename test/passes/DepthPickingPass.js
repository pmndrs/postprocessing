import test from "ava";
import { BasicDepthPacking, Vector3 } from "three";
import { DepthCopyMode, DepthPickingPass } from "postprocessing";

test("can be created and destroyed", t => {

	const object = new DepthPickingPass();
	object.dispose();

	t.pass();

});

test("reads the texel that contains the given position in full mode", async t => {

	const pass = new DepthPickingPass({ depthPacking: BasicDepthPacking, mode: DepthCopyMode.FULL });
	pass.setSize(10, 10);

	// Every texel stores its own index.
	const renderer = {
		setRenderTarget() {},
		render() {},
		readRenderTargetPixels(renderTarget, x, y, width, height, buffer) {

			// The actual renderer doesn't read pixels that are out of bounds.
			if(x >= 0 && x <= renderTarget.width - width && y >= 0 && y <= renderTarget.height - height) {

				buffer[0] = y * renderTarget.width + x;

			}

		}
	};

	const readTexel = (x, y) => {

		const result = pass.readDepth(new Vector3(x / 10 * 2 - 1, y / 10 * 2 - 1));
		pass.render(renderer);
		return result;

	};

	t.is(await readTexel(0, 0), 0);
	t.is(await readTexel(2.25, 3.25), 32);
	t.is(await readTexel(2.75, 3.75), 32);
	t.is(await readTexel(9.75, 9.75), 99);
	t.is(await readTexel(10, 10), 99);

	pass.dispose();

});
