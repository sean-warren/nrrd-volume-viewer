import { computeGradientMagnitudeAsync } from "shared/lib/gradientMagnitude";
import { computeHistogram } from "shared/lib/histogram";
import { logDebug, logError } from "shared/lib/logger";
import { defaultAttributes, generateVolumeId, store, updateVolume } from "shared/store";
import {
  setGradientTexture,
  setVolumeTexture,
} from "shared/store/textureCache";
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
 */
function getParserForFile(filename: string): VolumeParser {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const parser = parsers.find((p) => p.extensions.includes(ext));
  if (!parser) throw new Error(`No parser available for .${ext} files`);
  return parser;
}

/**
 * Load a volume from a URL.
 * Returns the serializable volume state (textures stored in cache).
 */
export async function loadVolume(url: string): Promise<VolumeState> {
  const parser = getParserForFile(url);

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Failed to fetch volume: ${response.status} ${response.statusText}`
    );
  }

  const buffer = await response.arrayBuffer();
  const volumeData = await parser.parse(buffer);

  return createVolumeState(url, volumeData);
}

/**
 * Create a VolumeState object from volume data.
 * Stores textures in the cache, returns serializable state for Redux.
 */
function createVolumeState(url: string, volumeData: VolumeData): VolumeState {
  const id = generateVolumeId();
  const name = url.split("/").pop() || "Volume";
  const { shape, voxelSize, voxels } = volumeData;

  // Create and cache the main texture
  const texture = createVolumeTexture(voxels, shape);
  setVolumeTexture(id, texture);

  // Compute histogram (fast, sync)
  const histogram = Array.from(computeHistogram(voxels));
  logDebug(`Computed histogram (256 bins)`);

  // Initial gradient status
  const gradientStatus = {
    computing: true,
    progress: 0,
    stage: "Starting",
  };

  // Start async gradient computation
  const gradientStartTime = performance.now();
  computeGradientMagnitudeAsync(voxels, shape, ({ progress, stage }) => {
    store.dispatch(
      updateVolume(id, {
        gradientStatus: { computing: true, progress, stage },
      })
    );
  })
    .then(({ texture }) => {
      const gradientTimeMs = performance.now() - gradientStartTime;
      logDebug(
        `Gradient computation completed in ${gradientTimeMs.toFixed(1)}ms)`
      );
      // Store gradient texture in cache
      setGradientTexture(id, texture);
      // Update Redux state
      store.dispatch(
        updateVolume(id, {
          gradientStatus: { computing: false, progress: 1, stage: "Complete" },
        })
      );
    })
    .catch((error) => {
      logError("Failed to compute gradient magnitude:", error);
      store.dispatch(
        updateVolume(id, {
          gradientStatus: { computing: false, progress: 0, stage: "Failed" },
        })
      );
    });

  return {
    id,
    name,
    shape,
    voxelSize,
    attributes: { ...defaultAttributes },
    histogram,
    gradientStatus,
  };
}

/**
 * Create a THREE.Data3DTexture from Uint8 volume data
 */
export function createVolumeTexture(
  data: Uint8Array,
  shape: [number, number, number]
): Data3DTexture {
  const [width, height, depth] = shape;
  const texture = new Data3DTexture(data, width, height, depth);

  texture.format = RedFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.wrapR = ClampToEdgeWrapping;
  texture.needsUpdate = true;

  logDebug(`Created 3D texture: ${width} x ${height} x ${depth}`);
  return texture;
}