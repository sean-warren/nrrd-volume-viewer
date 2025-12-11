import type { ColormapName } from "./colormaps";

/**
 * Complete state for a transfer function.
 * This defines how volume density values map to colors and opacity.
 */
export interface TransferFunctionValue {
  /** Which colormap to use (e.g., "turbo", "grayscale") */
  colormap: ColormapName;
  /** Global opacity multiplier [0, 1] */
  opacity: number;
  /** Density values below this are transparent [0, 1] */
  rangeMin: number;
  /** Density values above this are transparent [0, 1] */
  rangeMax: number;
  /** Start of colormap range to use [0, 1] */
  colormapMin: number;
  /** End of colormap range to use [0, 1] */
  colormapMax: number;
}

/** Callback that accepts either a new value or a functional updater */
export type TransferFunctionUpdater =
  | TransferFunctionValue
  | ((prev: TransferFunctionValue) => TransferFunctionValue);

/**
 * Props for the main TransferFunctionEditor component.
 * Minimal interface for easy integration into any app.
 */
export interface TransferFunctionEditorProps {
  /** Current transfer function state */
  value: TransferFunctionValue;
  /** Optional histogram data (256 bins, normalized to [0,1]) */
  histogram?: Float32Array;
  /** Called when any value changes - supports functional updates for stable callbacks */
  onChange: (updater: TransferFunctionUpdater) => void;
}

/**
 * Default transfer function value.
 * Useful for initializing state.
 */
export const DEFAULT_TRANSFER_FUNCTION: TransferFunctionValue = {
  colormap: "turbo",
  opacity: 0.8,
  rangeMin: 0.0,
  rangeMax: 1.0,
  colormapMin: 0.0,
  colormapMax: 1.0,
};
