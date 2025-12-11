import { computeGradientMagnitudeAsync } from "shared/lib/gradientMagnitude";
import { computeHistogram } from "shared/lib/histogram";
import { logDebug, logError } from "shared/lib/logger";
import {
  defaultAttributes,
  generateVolumeId,
  useVolumeStore,
} from "shared/store/volumeStore";
import type { VolumeData, VolumeParser, VolumeState } from "shared/types";
import {
  ClampToEdgeWrapping,
  Data3DTexture,
  LinearFilter,
  RedFormat,
  UnsignedByteType,
} from "three";
import { NRRDParser } from "./NRRDParser";

/** Registered parsers */
const parsers: VolumeParser[] = [
  new NRRDParser(),
  // Add new parsers here:
];

/**
 * Get the appropriate parser for a filename
 *
 * @param filename - The filename to get the parser for
 * @returns The parser for the filename
 * @throws If no parser is available for the filename
 */
function getParserForFile(filename: string): VolumeParser {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const parser = parsers.find((p) => p.extensions.includes(ext));
  if (!parser) throw new Error(`No parser available for .${ext} files`);

  return parser;
}

/**
 * Load a volume from a URL
 *
 * @param url - The URL to load the volume from
 * @returns The volume data
 * @throws If the volume cannot be loaded
 */
export async function loadVolume(url: string): Promise<VolumeState> {
  const parser = getParserForFile(url);

  const response = await fetch(url);
  if (!response.ok)
    throw new Error(
      `Failed to fetch volume: ${response.status} ${response.statusText}`
    );

  const buffer = await response.arrayBuffer();
  const volumeData = await parser.parse(buffer);

  return createVolumeState(url, volumeData);
}

/**
 * Create a VolumeState object from volume data
 *
 * @param url - The URL of the volume
 * @param volumeData - The volume data
 * @returns The VolumeState object (gradient texture computed async)
 */
const createVolumeState = (
  url: string,
  volumeData: VolumeData
): VolumeState => {
  const id = generateVolumeId();
  const name = url.split("/").pop() || "Volume";
  const texture = createVolumeTexture(volumeData.voxels, volumeData.shape);
  const shape = volumeData.shape;
  const voxelSize = volumeData.voxelSize;
  const attributes = { ...defaultAttributes };

  // Compute histogram for UI visualization (fast, do sync)
  const histogram = computeHistogram(volumeData.voxels);
  logDebug(`Computed histogram (256 bins)`);

  // Initial gradient status
  const gradientStatus = {
    computing: true,
    progress: 0,
    stage: "Starting",
  };

  // Start async gradient computation - will update store when ready
  const gradientStartTime = performance.now();
  computeGradientMagnitudeAsync(
    volumeData.voxels,
    volumeData.shape,
    // Progress callback
    ({ progress, stage }) => {
      useVolumeStore.getState().updateVolume(id, {
        gradientStatus: { computing: true, progress, stage },
      });
    }
  )
    .then(({ texture: gradientTexture, maxGradient }) => {
      const gradientTimeMs = performance.now() - gradientStartTime;
      logDebug(
        `Gradient computation completed in ${gradientTimeMs.toFixed(
          1
        )}ms (max: ${maxGradient.toFixed(2)})`
      );
      // Update the volume in the store with the gradient texture and clear status
      useVolumeStore.getState().updateVolume(id, {
        gradientTexture,
        gradientStatus: { computing: false, progress: 1, stage: "Complete" },
      });
    })
    .catch((error) => {
      logError("Failed to compute gradient magnitude:", error);
      useVolumeStore.getState().updateVolume(id, {
        gradientStatus: { computing: false, progress: 0, stage: "Failed" },
      });
    });

  return {
    id,
    name,
    texture,
    shape,
    voxelSize,
    attributes,
    histogram,
    gradientStatus,
  };
};

/**
 * Create a THREE.Data3DTexture from Uint8 volume data
 */
export function createVolumeTexture(
  data: Uint8Array,
  shape: [number, number, number]
): Data3DTexture {
  const [width, height, depth] = shape;

  const texture = new Data3DTexture(data, width, height, depth);

  // Single channel (grayscale) byte data
  texture.format = RedFormat;
  texture.type = UnsignedByteType;

  // Trilinear filtering for smooth interpolation
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;

  // Clamp to edge to prevent sampling outside volume
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.wrapR = ClampToEdgeWrapping;

  // Mark for upload to GPU
  texture.needsUpdate = true;

  logDebug(`Created 3D texture: ${width} x ${height} x ${depth}`);

  return texture;
}
