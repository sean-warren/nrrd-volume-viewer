/**
 * Compute a histogram from volume voxel data.
 *
 * @param voxels - Uint8 volume data
 * @param numBins - Number of histogram bins (default 256 for 8-bit data)
 * @returns Array of bin counts, normalized to [0, 1] range
 */
export function computeHistogram(
  voxels: Uint8Array,
  numBins: number = 256
): Float32Array {
  const histogram = new Uint32Array(numBins);

  // Count voxels in each bin
  for (let i = 0; i < voxels.length; i++) {
    const bin = Math.floor((voxels[i] / 255) * (numBins - 1));
    histogram[bin]++;
  }

  // Find max for normalization (skip bin 0 which often has background)
  let max = 0;
  for (let i = 1; i < numBins; i++) {
    if (histogram[i] > max) max = histogram[i];
  }

  // Normalize to [0, 1]
  const normalized = new Float32Array(numBins);
  if (max > 0) {
    for (let i = 0; i < numBins; i++) {
      normalized[i] = histogram[i] / max;
    }
  }

  return normalized;
}
