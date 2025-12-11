/**
 * Web Worker for Gradient Magnitude Computation
 *
 * Offloads heavy gradient computation to a background thread.
 * Returns the raw Uint8Array which is then converted to a texture on the main thread.
 * Sends progress updates during computation.
 */

// Range thresholds for robust normalization (as percent of min-max range)
const LOW_PERCENT = 0.002; // 0.2%
const HIGH_PERCENT = 0.998; // 99.8%

// 1D Gaussian kernel weights for separable 3-tap blur (σ ≈ 0.85)
const BLUR_WEIGHTS = [0.25, 0.5, 0.25];

export interface GradientWorkerInput {
  voxels: Uint8Array;
  shape: [number, number, number];
}

export interface GradientWorkerProgress {
  type: "progress";
  progress: number; // 0 to 1
  stage: string;
}

export interface GradientWorkerComplete {
  type: "complete";
  gradients: Uint8Array;
  maxGradient: number;
  shape: [number, number, number];
}

export type GradientWorkerOutput = GradientWorkerProgress | GradientWorkerComplete;

function reportProgress(progress: number, stage: string) {
  const msg: GradientWorkerProgress = { type: "progress", progress, stage };
  self.postMessage(msg);
}

/**
 * Compute gradient magnitude for each voxel in the volume.
 */
function computeGradientMagnitudeData(
  voxels: Uint8Array,
  shape: [number, number, number]
): { gradients: Uint8Array; maxGradient: number } {
  const [width, height, depth] = shape;
  const totalVoxels = width * height * depth;

  reportProgress(0, "Blurring");

  // Apply Gaussian blur to reduce noise before gradient computation
  const blurred = gaussianBlur3D(voxels, width, height, depth);

  reportProgress(0.3, "Computing gradients");

  // First pass: compute raw gradient magnitudes
  const rawGradients = new Float32Array(totalVoxels);
  let lastProgressReport = 0;

  for (let z = 0; z < depth; z++) {
    // Report progress periodically (every ~5%)
    const progress = 0.3 + (z / depth) * 0.5;
    if (progress - lastProgressReport > 0.05) {
      reportProgress(progress, "Computing gradients");
      lastProgressReport = progress;
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = x + y * width + z * width * height;

        // Compute gradient using central differences (or forward/backward at edges)
        const dx = computeDerivative(blurred, x, y, z, width, height, depth, 0);
        const dy = computeDerivative(blurred, x, y, z, width, height, depth, 1);
        const dz = computeDerivative(blurred, x, y, z, width, height, depth, 2);

        const magnitude = Math.sqrt(dx * dx + dy * dy + dz * dz);
        rawGradients[idx] = magnitude;
      }
    }
  }

  reportProgress(0.85, "Normalizing");

  // Compute normalization range (0.2% - 99.8% of min-max)
  const { lowValue, highValue, maxGradient } =
    computeNormalizationRange(rawGradients);

  // Second pass: normalize using percentile range and quantize to Uint8
  const normalizedGradients = new Uint8Array(totalVoxels);
  const range = highValue - lowValue;

  if (range > 0) {
    for (let i = 0; i < totalVoxels; i++) {
      // Clamp to percentile range, then normalize to [0, 1]
      const clamped = Math.max(lowValue, Math.min(highValue, rawGradients[i]));
      const normalized = (clamped - lowValue) / range;
      normalizedGradients[i] = Math.round(normalized * 255);
    }
  }

  reportProgress(1, "Complete");

  return { gradients: normalizedGradients, maxGradient };
}

/**
 * Find min and max values, then compute range thresholds.
 */
function computeNormalizationRange(values: Float32Array): {
  lowValue: number;
  highValue: number;
  maxGradient: number;
} {
  let min = Infinity;
  let max = -Infinity;

  for (let i = 0; i < values.length; i++) {
    if (values[i] < min) min = values[i];
    if (values[i] > max) max = values[i];
  }

  const range = max - min;

  return {
    lowValue: min + range * LOW_PERCENT,
    highValue: min + range * HIGH_PERCENT,
    maxGradient: max,
  };
}

/**
 * Apply separable 3D Gaussian blur using a 3-tap kernel.
 */
function gaussianBlur3D(
  voxels: Uint8Array,
  width: number,
  height: number,
  depth: number
): Float32Array {
  const totalVoxels = width * height * depth;

  let current = new Float32Array(totalVoxels);
  for (let i = 0; i < totalVoxels; i++) {
    current[i] = voxels[i];
  }

  let next = new Float32Array(totalVoxels);

  const clamp = (v: number, max: number) => Math.max(0, Math.min(max - 1, v));

  // Pass 1: Blur along X axis
  for (let z = 0; z < depth; z++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = x + y * width + z * width * height;
        const x0 = clamp(x - 1, width) + y * width + z * width * height;
        const x1 = idx;
        const x2 = clamp(x + 1, width) + y * width + z * width * height;
        next[idx] =
          BLUR_WEIGHTS[0] * current[x0] +
          BLUR_WEIGHTS[1] * current[x1] +
          BLUR_WEIGHTS[2] * current[x2];
      }
    }
  }
  [current, next] = [next, current];

  // Pass 2: Blur along Y axis
  for (let z = 0; z < depth; z++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = x + y * width + z * width * height;
        const y0 = x + clamp(y - 1, height) * width + z * width * height;
        const y1 = idx;
        const y2 = x + clamp(y + 1, height) * width + z * width * height;
        next[idx] =
          BLUR_WEIGHTS[0] * current[y0] +
          BLUR_WEIGHTS[1] * current[y1] +
          BLUR_WEIGHTS[2] * current[y2];
      }
    }
  }
  [current, next] = [next, current];

  // Pass 3: Blur along Z axis
  for (let z = 0; z < depth; z++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = x + y * width + z * width * height;
        const z0 = x + y * width + clamp(z - 1, depth) * width * height;
        const z1 = idx;
        const z2 = x + y * width + clamp(z + 1, depth) * width * height;
        next[idx] =
          BLUR_WEIGHTS[0] * current[z0] +
          BLUR_WEIGHTS[1] * current[z1] +
          BLUR_WEIGHTS[2] * current[z2];
      }
    }
  }

  return next;
}

/**
 * Compute partial derivative along one axis using finite differences.
 */
function computeDerivative(
  voxels: Float32Array,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  axis: number
): number {
  const getVoxel = (px: number, py: number, pz: number): number => {
    return voxels[px + py * width + pz * width * height];
  };

  if (axis === 0) {
    if (x === 0) {
      return getVoxel(x + 1, y, z) - getVoxel(x, y, z);
    } else if (x === width - 1) {
      return getVoxel(x, y, z) - getVoxel(x - 1, y, z);
    } else {
      return (getVoxel(x + 1, y, z) - getVoxel(x - 1, y, z)) / 2;
    }
  } else if (axis === 1) {
    if (y === 0) {
      return getVoxel(x, y + 1, z) - getVoxel(x, y, z);
    } else if (y === height - 1) {
      return getVoxel(x, y, z) - getVoxel(x, y - 1, z);
    } else {
      return (getVoxel(x, y + 1, z) - getVoxel(x, y - 1, z)) / 2;
    }
  } else {
    if (z === 0) {
      return getVoxel(x, y, z + 1) - getVoxel(x, y, z);
    } else if (z === depth - 1) {
      return getVoxel(x, y, z) - getVoxel(x, y, z - 1);
    } else {
      return (getVoxel(x, y, z + 1) - getVoxel(x, y, z - 1)) / 2;
    }
  }
}

// Worker message handler
self.onmessage = (e: MessageEvent<GradientWorkerInput>) => {
  const { voxels, shape } = e.data;
  const result = computeGradientMagnitudeData(voxels, shape);

  const output: GradientWorkerComplete = {
    type: "complete",
    gradients: result.gradients,
    maxGradient: result.maxGradient,
    shape,
  };

  // Transfer the buffer to avoid copying
  self.postMessage(output, [output.gradients.buffer]);
};
