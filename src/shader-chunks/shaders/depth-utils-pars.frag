/**
 * Decodes logarithmic perspective depth into projection depth. Ordinary and reversed depth pass through unchanged.
 *
 * @param depth - The sampled depth value.
 * @param near - The camera near plane value.
 * @param far - The camera far plane value.
 * @return The projection depth in the renderer's depth convention.
 */

float decodeDepth(const in float depth, const in float near, const in float far) {

	#if defined(USE_LOGARITHMIC_DEPTH_BUFFER) && defined(PERSPECTIVE_CAMERA) && !defined(USE_REVERSED_DEPTH_BUFFER)

		float d = exp2(depth * log2(far + 1.0)) - 1.0;
		return (far / (far - near)) * (1.0 - near / d);

	#else

		return depth;

	#endif

}

/**
 * Reads projection depth from the red channel of a depth texture.
 *
 * @param depthBuffer - The depth texture.
 * @param uv - The texture coordinates.
 * @param near - The camera near plane value.
 * @param far - The camera far plane value.
 * @return The depth.
 */

float readDepth(sampler2D depthBuffer, const in vec2 uv, const in float near, const in float far) {

	return decodeDepth(texture(depthBuffer, uv).r, near, far);

}

// Requires <camera_pars_fragment>

#if defined(CAMERA_NEAR) && defined(CAMERA_FAR)

	/**
	 * Reads projection depth using the current camera settings.
	 *
	 * @param depthBuffer - The depth texture.
	 * @param uv - The texture coordinates.
	 * @return The projection depth in the renderer's depth convention.
	 */

	float readDepth(sampler2D depthBuffer, const in vec2 uv) {

		return readDepth(depthBuffer, uv, CAMERA_NEAR, CAMERA_FAR);

	}

#endif
