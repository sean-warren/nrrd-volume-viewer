/**
 * Gradient Magnitude Computation
 *
 * Computes a per-voxel gradient magnitude texture for adaptive ray marching.
 * High gradient regions (edges/surfaces) indicate where smaller step sizes
 * should be used for detail; low gradient regions allow larger steps.
 *
 * Provides both sync and async (Web Worker) versions.
 */

import {
  ClampToEdgeWrapping,
  Data3DTexture,
  LinearFilter,
  RedFormat,
  UnsignedByteType,
} from "three";
import type {
  GradientWorkerInput,
  GradientWorkerOutput,
} from "./workers/gradientMagnitude.worker";

export interface GradientMagnitudeResult {
  texture: Data3DTexture;
  maxGradient: number;
}

export interface GradientComputeProgress {
  progress: number;
  stage: string;
}

/**
 * Create a 3D texture from gradient data
 */
function createGradientTexture(
  gradients: Uint8Array,
  shape: [number, number, number]
): Data3DTexture {
  const [width, height, depth] = shape;
  const texture = new Data3DTexture(gradients, width, height, depth);
  texture.format = RedFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.wrapR = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Compute gradient magnitude asynchronously using a Web Worker.
 * Returns a promise that resolves when computation is complete.
 * Optionally accepts a progress callback.
 */
export function computeGradientMagnitudeAsync(
  voxels: Uint8Array,
  shape: [number, number, number],
  onProgress?: (progress: GradientComputeProgress) => void
): Promise<GradientMagnitudeResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL("./workers/gradientMagnitude.worker.ts", import.meta.url),
      { type: "module" }
    );

    worker.onmessage = (e: MessageEvent<GradientWorkerOutput>) => {
      const data = e.data;

      if (data.type === "progress") {
        onProgress?.({ progress: data.progress, stage: data.stage });
      } else if (data.type === "complete") {
        const texture = createGradientTexture(data.gradients, data.shape);
        worker.terminate();
        resolve({ texture, maxGradient: data.maxGradient });
      }
    };

    worker.onerror = (error) => {
      worker.terminate();
      reject(error);
    };

    // Transfer the voxel buffer to avoid copying
    const voxelsCopy = new Uint8Array(voxels);
    const input: GradientWorkerInput = { voxels: voxelsCopy, shape };
    worker.postMessage(input, [voxelsCopy.buffer]);
  });
}

// Keep synchronous version for backwards compatibility
// Range thresholds for robust normalization (as percent of min-max range)
const LOW_PERCENT = 0.002; // 0.2%
const HIGH_PERCENT = 0.998; // 99.8%

// 1D Gaussian kernel weights for separable 3-tap blur (σ ≈ 0.85)
// Weights: [0.25, 0.5, 0.25] - simple binomial kernel
const BLUR_WEIGHTS = [0.25, 0.5, 0.25];

/**
 * Compute gradient magnitude for each voxel in the volume.
 *
 * @param voxels - Raw volume data (Uint8Array, values 0-255)
 * @param shape - Volume dimensions [width, height, depth]
 * @returns Gradient magnitude texture and max gradient value
 */
export function computeGradientMagnitude(
  voxels: Uint8Array,
  shape: [number, number, number]
): GradientMagnitudeResult {
  const [width, height, depth] = shape;
  const totalVoxels = width * height * depth;

  // Apply Gaussian blur to reduce noise before gradient computation
  const blurred = gaussianBlur3D(voxels, width, height, depth);

  // First pass: compute raw gradient magnitudes
  const rawGradients = new Float32Array(totalVoxels);

  for (let z = 0; z < depth; z++) {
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
  // If range is 0, all gradients are the same (uniform volume)

  // Create 3D texture
  const texture = new Data3DTexture(normalizedGradients, width, height, depth);
  texture.format = RedFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.wrapR = ClampToEdgeWrapping;
  texture.needsUpdate = true;

  return { texture, maxGradient };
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
 *
 * Uses three passes (one per axis) for O(n) complexity instead of O(n³).
 * Clamps at boundaries (replicates edge values).
 */
function gaussianBlur3D(
  voxels: Uint8Array,
  width: number,
  height: number,
  depth: number
): Float32Array {
  const totalVoxels = width * height * depth;

  // Use Float32 for intermediate precision
  let current = new Float32Array(totalVoxels);
  for (let i = 0; i < totalVoxels; i++) {
    current[i] = voxels[i];
  }

  let next = new Float32Array(totalVoxels);

  // Helper to get index with boundary clamping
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
 *
 * Uses central differences for interior voxels, forward/backward at boundaries.
 *
 * @param voxels - Volume data (blurred Float32Array)
 * @param x, y, z - Current voxel position
 * @param width, height, depth - Volume dimensions
 * @param axis - 0=x, 1=y, 2=z
 * @returns Partial derivative value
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
    // X derivative
    if (x === 0) {
      // Forward difference at left boundary
      return getVoxel(x + 1, y, z) - getVoxel(x, y, z);
    } else if (x === width - 1) {
      // Backward difference at right boundary
      return getVoxel(x, y, z) - getVoxel(x - 1, y, z);
    } else {
      // Central difference (divided by 2 for proper scaling)
      return (getVoxel(x + 1, y, z) - getVoxel(x - 1, y, z)) / 2;
    }
  } else if (axis === 1) {
    // Y derivative
    if (y === 0) {
      return getVoxel(x, y + 1, z) - getVoxel(x, y, z);
    } else if (y === height - 1) {
      return getVoxel(x, y, z) - getVoxel(x, y - 1, z);
    } else {
      return (getVoxel(x, y + 1, z) - getVoxel(x, y - 1, z)) / 2;
    }
  } else {
    // Z derivative
    if (z === 0) {
      return getVoxel(x, y, z + 1) - getVoxel(x, y, z);
    } else if (z === depth - 1) {
      return getVoxel(x, y, z) - getVoxel(x, y, z - 1);
    } else {
      return (getVoxel(x, y, z + 1) - getVoxel(x, y, z - 1)) / 2;
    }
  }
}
