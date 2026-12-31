#include <packing>
#include <pp_camera_pars_fragment>
#include <pp_default_output_pars_fragment>
#include <pp_depth_buffer_pars_fragment>
#include <pp_depth_utils_pars_fragment>
#include <pp_normal_codec_pars_fragment>

in vec2 vUv;

/**
 * Estimates a tangent along one screen axis, avoiding differences across silhouettes.
 */

vec3 getTangent(const in vec2 uv, const in vec2 offset, const in float depth, const in vec3 position) {

	float a = readDepth(depthBuffer, uv - offset);
	float b = readDepth(depthBuffer, uv + offset);

	// At the image boundary only the inward difference is valid.
	if(any(lessThan(uv, offset))) {

		return getViewPosition(uv + offset, b) - position;

	}

	if(any(greaterThan(uv + offset, vec2(1.0)))) {

		return position - getViewPosition(uv - offset, a);

	}

	vec2 error = abs(vec2(a, b) - depth);

	if(all(greaterThanEqual(uv, 2.0 * offset)) && all(lessThan(uv + 2.0 * offset, vec2(1.0)))) {

		// Projected depth is linear across a plane. Extrapolate each side to the center.
		float c = readDepth(depthBuffer, uv - 2.0 * offset);
		float d = readDepth(depthBuffer, uv + 2.0 * offset);
		vec2 residual = abs((vec2(a, b) - depth) + (vec2(a, b) - vec2(c, d)));

		if(residual.x != residual.y) {

			error = residual;

		}

	}

	return (error.x < error.y) ? position - getViewPosition(uv - offset, a) : getViewPosition(uv + offset, b) - position;

}

void main() {

	vec2 size = vec2(textureSize(depthBuffer, 0));
	vec2 uv = (floor(vUv * size) + 0.5) / size;
	float depth = readDepth(depthBuffer, uv);
	vec3 position = getViewPosition(uv, depth);

	vec3 dx = getTangent(uv, vec2(1.0 / size.x, 0.0), depth, position);
	vec3 dy = getTangent(uv, vec2(0.0, 1.0 / size.y), depth, position);
	out_Color = vec4(pp_encodeNormal(cross(dx, dy)), 0.0, 1.0);

}
