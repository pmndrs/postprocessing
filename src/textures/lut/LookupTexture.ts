import {
	Color,
	Data3DTexture,
	DataTexture,
	FloatType,
	LinearFilter,
	LinearSRGBColorSpace,
	MathUtils,
	RGBAFormat,
	SRGBColorSpace,
	Texture,
	TypedArray,
	UnsignedByteType,
	Vector3
} from "three";

import { RawImageData } from "../RawImageData.js";
import { LUTDomainBounds } from "./LUTDomainBounds.js";
import workerProgram from "temp/lut/worker.txt";

const c = new Color();

/**
 * Creates independent input domain bounds, using the default domain when no bounds are provided.
 *
 * @param texture - The texture to copy the bounds from.
 * @return The input domain bounds.
 */

function createDomainBounds(texture?: Texture): LUTDomainBounds {

	const source = texture?.userData as Partial<LUTDomainBounds> | undefined;
	const domainMin = new Vector3(0, 0, 0);
	const domainMax = new Vector3(1, 1, 1);

	if(source?.domainMin !== undefined && source.domainMax !== undefined) {

		domainMin.copy(source.domainMin);
		domainMax.copy(source.domainMax);

	}

	return { domainMin, domainMax };

}

/**
 * A 3D lookup texture (LUT).
 *
 * @category Textures
 */

export class LookupTexture extends Data3DTexture {

	/**
	 * Constructs a cubic 3D lookup texture.
	 *
	 * @param data - The pixel data. The default format is RGBA.
	 * @param size - The sidelength.
	 */

	constructor(data: TypedArray | null, size: number) {

		super(data, size, size, size);

		this.type = FloatType;
		this.minFilter = LinearFilter;
		this.unpackAlignment = 1;
		this.needsUpdate = true;

		this.userData = createDomainBounds();

	}

	/**
	 * Copies the given texture and its input domain.
	 *
	 * @param source - The 3D texture to copy.
	 * @return This texture.
	 */

	override copy(source: Data3DTexture): this {

		const domainBounds = createDomainBounds(source);
		super.copy(source);
		Object.assign(this.userData, domainBounds);

		return this;

	}

	/**
	 * Creates an upscaled LUT using tetrahedral interpolation.
	 *
	 * @param size - The target sidelength.
	 * @param transferData - Extra fast mode that modifies the data of this LUT. Disable to keep the original data intact.
	 * @return A promise that resolves with a new LUT upon completion.
	 */

	async scaleUp(size: number, transferData = true): Promise<LookupTexture> {

		const image = this.image;

		if(size <= image.width) {

			return Promise.reject(new Error("The target size must be greater than the current size"));

		}

		return new Promise<LookupTexture>((resolve, reject) => {

			const workerURL = URL.createObjectURL(new Blob([workerProgram], { type: "text/javascript" }));
			const worker = new Worker(workerURL);
			worker.addEventListener("error", (event) => reject(event.error as Error));
			worker.addEventListener("message", (event: MessageEvent<ArrayBufferView<ArrayBuffer>>) => {

				const lut = new LookupTexture(event.data as TypedArray, size);
				lut.colorSpace = this.colorSpace;
				lut.type = this.type;
				lut.name = this.name;
				lut.userData = { ...this.userData, ...createDomainBounds(this) };

				URL.revokeObjectURL(workerURL);
				resolve(lut);

			});

			const transferList = (transferData && image.data !== null) ? [image.data.buffer] : [];

			worker.postMessage({
				data: image.data,
				size
			}, transferList);

		});

	}

	/**
	 * Applies the given LUT to this one using trilinear interpolation.
	 *
	 * RGB values are clamped to [0, 1] before sampling.
	 *
	 * @param lut - A LUT. Must have the same dimensions, type and format as this LUT.
	 * @throws If the given LUT can't be applied.
	 * @return This texture.
	 */

	applyLUT(lut: LookupTexture): this {

		const img0 = this.image;
		const img1 = lut.image;

		const size0 = Math.min(img0.width, img0.height, img0.depth);
		const size1 = Math.min(img1.width, img1.height, img1.depth);

		if(size0 !== size1) {

			throw new Error("Size mismatch");

		} else if(lut.type !== FloatType || this.type !== FloatType) {

			throw new Error("Both LUTs must be FloatType textures");

		} else if(lut.format !== RGBAFormat || this.format !== RGBAFormat) {

			throw new Error("Both LUTs must be RGBA textures");

		} else if(img0.data === null || img1.data === null) {

			throw new Error("The image data must not be null");

		}

		const data0 = img0.data;
		const data1 = img1.data;

		// Snapshot the samples if writing the result can change the lookup data.
		const samples = (data0.buffer === data1.buffer) ? data1.slice() : data1;

		const size = size0;
		const sizeSq = size ** 2;
		const s = size - 1;

		for(let i = 0, l = size ** 3; i < l; ++i) {

			const i4 = i * 4;

			const x = MathUtils.clamp(data0[i4 + 0], 0.0, 1.0) * s;
			const y = MathUtils.clamp(data0[i4 + 1], 0.0, 1.0) * s;
			const z = MathUtils.clamp(data0[i4 + 2], 0.0, 1.0) * s;
			const x0 = Math.floor(x);
			const y0 = Math.floor(y);
			const z0 = Math.floor(z);

			const xWeight = x - x0;
			const yWeight = y - y0;
			const zWeight = z - z0;
			const xOffset = (Math.ceil(x) - x0) * 4;
			const yOffset = (Math.ceil(y) - y0) * size * 4;
			const zOffset = (Math.ceil(z) - z0) * sizeSq * 4;

			const corner = (x0 + y0 * size + z0 * sizeSq) * 4;

			for(let channel = 0; channel < 3; ++channel) {

				const i000 = corner + channel;
				const i010 = i000 + yOffset;
				const i001 = i000 + zOffset;
				const i011 = i001 + yOffset;

				const c00 = MathUtils.lerp(samples[i000], samples[i000 + xOffset], xWeight);
				const c10 = MathUtils.lerp(samples[i010], samples[i010 + xOffset], xWeight);
				const c01 = MathUtils.lerp(samples[i001], samples[i001 + xOffset], xWeight);
				const c11 = MathUtils.lerp(samples[i011], samples[i011 + xOffset], xWeight);

				const c0 = MathUtils.lerp(c00, c10, yWeight);
				const c1 = MathUtils.lerp(c01, c11, yWeight);

				data0[i4 + channel] = MathUtils.lerp(c0, c1, zWeight);

			}

		}

		this.needsUpdate = true;

		return this;

	}

	/**
	 * Converts the LUT data into unsigned byte data.
	 *
	 * Values are clamped to [0, 1] before quantization.
	 * This is a lossy operation which should only be performed after all other transformations have been applied.
	 *
	 * @return This texture.
	 */

	convertToUint8(): this {

		if(this.type === FloatType) {

			const img = this.image;
			const floatData = img.data!;
			const uint8Data = new Uint8Array(floatData.length);

			for(let i = 0, l = floatData.length; i < l; ++i) {

				uint8Data[i] = MathUtils.clamp(floatData[i], 0.0, 1.0) * 255 + 0.5;

			}

			this.source.data = Object.assign({}, img, { data: uint8Data });
			this.type = UnsignedByteType;
			this.needsUpdate = true;

		}

		return this;

	}

	/**
	 * Converts the LUT data into float data.
	 *
	 * @return This texture.
	 */

	convertToFloat(): this {

		if(this.type === UnsignedByteType) {

			const img = this.image;
			const uint8Data = img.data!;
			const floatData = new Float32Array(uint8Data.length);

			for(let i = 0, l = uint8Data.length; i < l; ++i) {

				floatData[i] = uint8Data[i] / 255;

			}

			this.source.data = Object.assign({}, img, { data: floatData });
			this.type = FloatType;
			this.needsUpdate = true;

		}

		return this;

	}

	/**
	 * Converts the output of this LUT into sRGB color space.
	 *
	 * @return This texture.
	 */

	convertLinearToSRGB(): this {

		const img = this.image;
		const data = img.data!;

		if(this.type !== FloatType) {

			throw new Error("Color space conversion requires FloatType data");

		}

		for(let i = 0, l = data.length; i < l; i += 4) {

			c.fromArray(data, i).convertLinearToSRGB().toArray(data, i);

		}

		this.colorSpace = SRGBColorSpace;
		this.needsUpdate = true;

		return this;

	}

	/**
	 * Converts the output of this LUT into linear color space.
	 *
	 * @return This texture.
	 */

	convertSRGBToLinear(): this {

		const img = this.image;
		const data = img.data!;

		if(this.type !== FloatType) {

			throw new Error("Color space conversion requires FloatType data");

		}

		for(let i = 0, l = data.length; i < l; i += 4) {

			c.fromArray(data, i).convertSRGBToLinear().toArray(data, i);

		}

		this.colorSpace = LinearSRGBColorSpace;
		this.needsUpdate = true;

		return this;

	}

	/**
	 * Converts this LUT into a 2D data texture.
	 *
	 * @remarks Custom {@link LUTDomainBounds} are stored in `userData`.
	 * @return The texture.
	 */

	toDataTexture(): DataTexture {

		const img = this.image;
		const width = img.width;
		const height = img.height * img.depth;

		const texture = new DataTexture(img.data, width, height);
		texture.name = this.name;
		texture.type = this.type;
		texture.format = this.format;
		texture.colorSpace = this.colorSpace;
		texture.minFilter = LinearFilter;
		texture.magFilter = LinearFilter;
		texture.wrapS = this.wrapS;
		texture.wrapT = this.wrapT;
		texture.generateMipmaps = false;
		texture.needsUpdate = true;
		texture.userData = this.userData;

		return texture;

	}

	/**
	 * Clones this texture.
	 *
	 * @return The cloned texture.
	 */

	override clone(): this {

		return LookupTexture.from(this) as this;

	}

	/**
	 * Creates a new 3D LUT by copying a given LUT.
	 *
	 * Supports common image-based 2D textures.
	 *
	 * @param texture - The LUT. Assumed to be cubic.
	 * @return A new 3D LUT.
	 */

	static from(texture: Texture): LookupTexture {

		const image = texture.image as ImageData | Data3DTexture["image"];
		const { width, height } = image;
		const size = Math.min(width, height);

		let data: TypedArray | null;

		if(typeof Image !== "undefined" && image instanceof Image) {

			// Convert the image into RGBA Uint8 data.
			const rawImageData = RawImageData.from(image);
			const src = rawImageData.data;

			// Horizontal layout?
			if(width > height) {

				data = new Uint8Array(src.length);

				// Slices -> Rows -> Columns.
				for(let z = 0; z < size; ++z) {

					for(let y = 0; y < size; ++y) {

						for(let x = 0; x < size; ++x) {

							// Source: horizontal arrangement. Swap Y and Z.
							const i4 = (x + z * size + y * size * size) * 4;

							// Target: vertical arrangement.
							const j4 = (x + y * size + z * size * size) * 4;

							data[j4 + 0] = src[i4 + 0];
							data[j4 + 1] = src[i4 + 1];
							data[j4 + 2] = src[i4 + 2];
							data[j4 + 3] = src[i4 + 3];

						}

					}

				}

			} else {

				// Same layout: convert from Uint8ClampedArray to Uint8Array.
				data = new Uint8Array(src.buffer);

			}

		} else {

			data = image.data?.slice() ?? null;

		}

		const lut = new LookupTexture(data, size);
		lut.colorSpace = texture.colorSpace;
		lut.type = texture.type;
		lut.name = texture.name;

		lut.userData = createDomainBounds(texture);

		return lut;

	}

	/**
	 * Creates a neutral 3D LUT.
	 *
	 * @param size - The sidelength.
	 * @return A neutral 3D LUT.
	 */

	static createNeutral(size: number): LookupTexture {

		const data = new Float32Array(size ** 3 * 4);
		const sizeSq = size ** 2;
		const s = 1.0 / (size - 1.0);

		for(let r = 0; r < size; ++r) {

			for(let g = 0; g < size; ++g) {

				for(let b = 0; b < size; ++b) {

					const i4 = (r + g * size + b * sizeSq) * 4;
					data[i4 + 0] = r * s;
					data[i4 + 1] = g * s;
					data[i4 + 2] = b * s;
					data[i4 + 3] = 1.0;

				}

			}

		}

		const lut = new LookupTexture(data, size);
		lut.name = "neutral";

		return lut;

	}

}
