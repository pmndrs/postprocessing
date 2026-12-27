import test from "ava";
import { GaussKernel } from "postprocessing";

test("can be instantiated", t => {

	t.truthy(new GaussKernel(3));

});

test("covers all discrete samples with linear sampling", t => {

	for(let kernelSize = 3; kernelSize <= 35; kernelSize += 2) {

		const object = new GaussKernel(kernelSize);
		const { offsets, weights, linearOffsets, linearWeights } = object;
		const result = new Float64Array(offsets.length);

		for(let i = 0; i < object.linearSteps; ++i) {

			// Distribute the weight among the two texels next to the sampling position.
			const texel = Math.floor(linearOffsets[i]);
			const fraction = linearOffsets[i] - texel;
			result[texel] += linearWeights[i] * (1.0 - fraction);

			if(fraction > 0.0) {

				result[texel + 1] += linearWeights[i] * fraction;

			}

		}

		t.true(result.every((x, i) => Math.abs(x - weights[i]) < 1e-9), `kernel size ${kernelSize}`);

	}

});
