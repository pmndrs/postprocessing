#include <pp_default_output_pars_fragment>
#include <pp_input_buffer_pars_fragment>
#include <pp_resolution_pars_fragment>

#ifdef BILATERAL

	#include <packing>
	#include <pp_camera_pars_fragment>
	#include <pp_depth_utils_pars_fragment>

	#ifdef NORMAL_DEPTH

		#ifdef GL_FRAGMENT_PRECISION_HIGH

			uniform highp sampler2D normalDepthBuffer;

		#else

			uniform mediump sampler2D normalDepthBuffer;

		#endif

	#else

		#include <pp_depth_buffer_pars_fragment>

	#endif

	uniform float distanceThreshold;

	/**
	 * Reads a depth sample in view-space units.
	 *
	 * @param uv - The texture coordinates.
	 * @return The view-space Z coordinate.
	 */

	float getSampleViewZ(const in vec2 uv) {

		#ifdef NORMAL_DEPTH

			return getViewZ(decodeDepth(texture(normalDepthBuffer, uv).a, CAMERA_NEAR, CAMERA_FAR));

		#else

			return getViewZ(readDepth(depthBuffer, uv));

		#endif

	}

#endif

#define getTexel(uv) texture(inputBuffer, uv)

uniform float scale;
in vec2 vUv;

void main() {

	vec4 result = vec4(0.0);

	#ifdef BILATERAL

		float w = 0.0;
		float centerViewZ = getSampleViewZ(vUv);
		vec2 s = resolution.zw * scale;

		for(int x = -KERNEL_SIZE_HALF; x <= KERNEL_SIZE_HALF; ++x) {

			for(int y = -KERNEL_SIZE_HALF; y <= KERNEL_SIZE_HALF; ++y) {

				vec2 coords = vUv + vec2(x, y) * s;
				vec4 c = getTexel(coords);
				float z = (x == 0 && y == 0) ? centerViewZ : getSampleViewZ(coords);

				float d = step(abs(z - centerViewZ), distanceThreshold);
				result += c * d;
				w += d;

			}

		}

		out_Color = result / max(w, 1.0);

	#else

		vec2 s = resolution.zw * scale;

		for(int x = -KERNEL_SIZE_HALF; x <= KERNEL_SIZE_HALF; ++x) {

			for(int y = -KERNEL_SIZE_HALF; y <= KERNEL_SIZE_HALF; ++y) {

				result += getTexel(vUv + vec2(x, y) * s);

			}

		}

		out_Color = result * INV_KERNEL_SIZE_SQ;

	#endif

}
