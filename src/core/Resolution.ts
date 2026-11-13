import { EventDispatcher, Vector2, Vector2Like } from "three";
import { BaseEventMap } from "./BaseEventMap.js";

const AUTO_SIZE = -1;

/**
 * A resolution.
 *
 * @category Core
 */

export class Resolution extends EventDispatcher<BaseEventMap> implements Vector2Like {

	/**
	 * An auto sizing constant.
	 *
	 * Can be used to automatically calculate the width or height based on the original aspect ratio.
	 */

	static readonly AUTO_SIZE = AUTO_SIZE;

	/**
	 * The unscaled base resolution in logical pixels.
	 */

	private readonly baseSize: Vector2;

	/**
	 * The unscaled preferred resolution in logical pixels.
	 */

	private readonly preferredSize: Vector2;

	/**
	 * The effective resolution in absolute pixels.
	 */

	private readonly effectiveSize: Vector2;

	/**
	 * A change event listener for the {@link source} resolution.
	 */

	private readonly sourceListener: () => void;

	/**
	 * @see {@link setSource}
	 */

	private source: Resolution | null;

	/**
	 * @see {@link pixelRatio}
	 */

	private _pixelRatio: number;

	/**
	 * @see {@link scale}
	 */

	private _scale: number;

	/**
	 * Constructs a new resolution.
	 *
	 * @param width - The preferred width.
	 * @param height - The preferred height.
	 * @param scale - A resolution scale.
	 */

	constructor(width = AUTO_SIZE, height = AUTO_SIZE, scale = 1.0) {

		super();

		this.baseSize = new Vector2(1, 1);
		this.preferredSize = new Vector2(width, height);
		this.effectiveSize = new Vector2();

		this.sourceListener = () => this.onSourceChange();
		this.source = null;

		this._pixelRatio = 1.0;
		this._scale = scale;

		this.addEventListener("change", () => this.updateEffectiveSize());
		this.updateEffectiveSize();

	}

	// #region Accessors

	/**
	 * The effective width, calculated based on the preferred size, pixel ratio and resolution scale.
	 */

	get width(): number {

		return this.effectiveSize.width;

	}

	/**
	 * The effective height, calculated based on the preferred size, pixel ratio and resolution scale.
	 */

	get height(): number {

		return this.effectiveSize.height;

	}

	/**
	 * The aspect ratio.
	 */

	get aspectRatio(): number {

		return this.baseSize.width / this.baseSize.height;

	}

	/**
	 * The device pixel ratio.
	 *
	 * @defaultValue 1.0
	 */

	get pixelRatio(): number {

		return this._pixelRatio;

	}

	set pixelRatio(value: number) {

		if(this.source !== null) {

			// Ignore manual base size changes when there's an active source resolution.
			return;

		}

		if(this._pixelRatio !== value) {

			this._pixelRatio = value;
			this.setChanged();

		}

	}

	/**
	 * The resolution scale.
	 *
	 * @defaultValue 1.0
	 */

	get scale(): number {

		return this._scale;

	}

	set scale(value: number) {

		if(this._scale !== value) {

			this._scale = value;
			this.preferredSize.setScalar(AUTO_SIZE);
			this.setChanged();

		}

	}

	/**
	 * The {@link pixelRatio} multiplied by the {@link scale}.
	 */

	get scaledPixelRatio(): number {

		return this._pixelRatio * this._scale;

	}

	/**
	 * The unscaled base width in logical pixels.
	 *
	 * @defaultValue 1
	 */

	get baseWidth(): number {

		return this.baseSize.width;

	}

	set baseWidth(value: number) {

		if(this.baseSize.width !== value) {

			this.baseSize.width = value;
			this.setChanged();

		}

	}

	/**
	 * The unscaled base height in logical pixels.
	 *
	 * @defaultValue 1
	 */

	get baseHeight(): number {

		return this.baseSize.height;

	}

	set baseHeight(value: number) {

		if(this.baseSize.height !== value) {

			this.baseSize.height = value;
			this.setChanged();

		}

	}

	/**
	 * The unscaled preferred width in logical pixels.
	 *
	 * @defaultValue {@link Resolution.AUTO_SIZE}
	 */

	get preferredWidth(): number {

		return this.preferredSize.width;

	}

	set preferredWidth(value: number) {

		if(this.preferredSize.width !== value) {

			this.preferredSize.width = value;
			this.setChanged();

		}

	}

	/**
	 * The unscaled preferred height in logical pixels.
	 *
	 * @defaultValue {@link Resolution.AUTO_SIZE}
	 */

	get preferredHeight(): number {

		return this.preferredSize.height;

	}

	set preferredHeight(value: number) {

		if(this.preferredSize.height !== value) {

			this.preferredSize.height = value;
			this.setChanged();

		}

	}

	get x(): number { return this.width; }
	get y(): number { return this.height; }

	// #endregion

	/**
	 * Calculates the effective size.
	 */

	private updateEffectiveSize(): void {

		const base = this.baseSize;
		const preferred = this.preferredSize;
		const effective = this.effectiveSize;

		effective.copy(base);

		if(preferred.width !== AUTO_SIZE) {

			// Absolute width.
			effective.width = preferred.width;

		} else if(preferred.height !== AUTO_SIZE) {

			// Dynamic width, absolute height.
			effective.width = Math.round(preferred.height * (base.width / Math.max(base.height, 1)));

		}

		if(preferred.height !== AUTO_SIZE) {

			// Absolute height.
			effective.height = preferred.height;

		} else if(preferred.width !== AUTO_SIZE) {

			// Dynamic height, absolute width.
			effective.height = Math.round(preferred.width / Math.max(base.width / Math.max(base.height, 1), 1));

		}

		effective.multiplyScalar(this.scaledPixelRatio).floor();

	}

	/**
	 * Handles {@link source} resolution changes.
	 */

	private onSourceChange(): void {

		if(this.source === null) {

			return;

		}

		if(!this.baseSize.equals(this.source.effectiveSize)) {

			this.baseSize.copy(this.source.effectiveSize);
			this.setChanged();

		}

	}

	/**
	 * Dispatches a `change` event.
	 */

	protected setChanged(): void {

		this.dispatchEvent({ type: "change" });

	}

	/**
	 * Sets the base size in logical pixels.
	 *
	 * @param width - The width.
	 * @param height - The height.
	 */

	setBaseSize(width: number, height: number): void {

		if(this.source !== null) {

			// Ignore manual base size changes when there's an active source resolution.
			return;

		}

		if(this.baseSize.width !== width || this.baseSize.height !== height) {

			this.baseSize.set(width, height);
			this.setChanged();

		}

	}

	/**
	 * Alias for {@link setBaseSize}.
	 *
	 * @param width - The width.
	 * @param height - The height.
	 */

	setSize(width: number, height: number): void {

		this.setBaseSize(width, height);

	}

	/**
	 * Copies the base size of a given resolution.
	 *
	 * @param resolution - A resolution.
	 */

	copyBaseSize(resolution: Resolution): void {

		if(this.source !== null) {

			// Ignore manual base size changes when there's an active source resolution.
			return;

		}

		if(!this.baseSize.equals(resolution.baseSize)) {

			this.baseSize.copy(resolution.baseSize);
			this.setChanged();

		}

	}

	/**
	 * Sets the preferred size in logical pixels.
	 *
	 * @param width - The width.
	 * @param height - The height.
	 */

	setPreferredSize(width: number, height: number): void {

		if(this.preferredSize.width !== width || this.preferredSize.height !== height) {

			this.preferredSize.set(width, height);
			this.setChanged();

		}

	}

	/**
	 * Copies the preferred size of a given resolution.
	 *
	 * @param resolution - A resolution.
	 */

	copyPreferredSize(resolution: Resolution): void {

		if(!this.preferredSize.equals(resolution.preferredSize)) {

			this.preferredSize.copy(resolution.preferredSize);
			this.setChanged();

		}

	}

	/**
	 * Resets the preferred size to {@link AUTO_SIZE}.
	 */

	resetPreferredSize(): void {

		if(this.preferredSize.width !== AUTO_SIZE || this.preferredSize.height !== AUTO_SIZE) {

			this.preferredSize.set(AUTO_SIZE, AUTO_SIZE);
			this.setChanged();

		}

	}

	/**
	 * Copies the given resolution.
	 *
	 * @param resolution - The resolution.
	 */

	copy(resolution: Resolution): void {

		if(!this.equals(resolution)) {

			this.preferredSize.copy(resolution.preferredSize);
			this.baseSize.copy(resolution.baseSize);
			this._pixelRatio = resolution.pixelRatio;
			this._scale = resolution.scale;
			this.setChanged();

		}

	}

	/**
	 * Checks if this resolution strictly equals the given resolution.
	 *
	 * This method compares all settings individually, not just the effective {@link width} and {@link height}.
	 *
	 * @param resolution - A resolution.
	 * @return True if all of the resolution settings are the same.
	 */

	equals(resolution: Resolution): boolean {

		return (
			this.scale === resolution.scale &&
			this.pixelRatio === resolution.pixelRatio &&
			this.baseSize.equals(resolution.baseSize) &&
			this.preferredSize.equals(resolution.preferredSize)
		);

	}

	/**
	 * Checks if this resolution's effective size equals that of the given resolution.
	 *
	 * This method compares only the effective {@link width} and {@link height}.
	 *
	 * @param resolution - A resolution.
	 * @return True if the effective size is the same.
	 */

	effectivelyEquals(resolution: Resolution): boolean {

		return this.effectiveSize.equals(resolution.effectiveSize);

	}

	/**
	 * Uses the effective size of the given resolution as the base size and keeps it synchronized.
	 *
	 * @remarks The {@link pixelRatio} will be set to `1.0` while a source is active.
	 * @param value - The source resolution. Set to `null` to disconnect.
	 */

	setSource(value: Resolution | null): void {

		if(this.source === value) {

			return;

		}

		this.source?.removeEventListener("change", this.sourceListener);
		this.source = value;

		if(this.source !== null) {

			// Set the pixel ratio to 1 when using a source resolution.
			this._pixelRatio = 1.0;

			// Set up the listener and update the base size now.
			this.source.addEventListener("change", this.sourceListener);
			this.onSourceChange();

		}

	}

}
