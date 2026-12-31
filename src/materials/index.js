export * from "./AdaptiveLuminanceMaterial.js";
export * from "./BokehMaterial.js";
export * from "./BoxBlurMaterial.js";
export * from "./CircleOfConfusionMaterial.js";
export * from "./KawaseBlurMaterial.js";
export * from "./CopyMaterial.js";
export * from "./DepthComparisonMaterial.js";
export * from "./DepthCopyMaterial.js";
export * from "./DepthDownsamplingMaterial.js";
export * from "./DepthMaskMaterial.js";
export * from "./DownsamplingMaterial.js";
export * from "./EdgeDetectionMaterial.js";
export * from "./EdgeDetectionMaterial.js";
export * from "./EffectMaterial.js";
export * from "./GaussianBlurMaterial.js";
export * from "./GodRaysMaterial.js";
export * from "./LuminanceMaterial.js";
export * from "./MaskMaterial.js";
export * from "./OutlineMaterial.js";
export * from "./SMAAWeightsMaterial.js";
export * from "./SSAOMaterial.js";
export * from "./TiltShiftBlurMaterial.js";
export * from "./UpsamplingMaterial.js";

/**
 * @deprecated Renamed to KawaseBlurMaterial.
 */

export { KawaseBlurMaterial as ConvolutionMaterial } from "./KawaseBlurMaterial.js";

/**
 * @deprecated Renamed to EdgeDetectionMaterial.
 */

export { EdgeDetectionMaterial as ColorEdgesMaterial } from "./EdgeDetectionMaterial.js";

/**
 * @deprecated Renamed to OutlineMaterial.
 */

export { OutlineMaterial as OutlineEdgesMaterial } from "./OutlineMaterial.js";
