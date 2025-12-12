import { computeGradientMagnitudeAsync } from "shared/lib/gradientMagnitude";
import { computeHistogram } from "shared/lib/histogram";
import { logDebug, logError } from "shared/lib/logger";
import {
  addDocument,
  addViewport,
  generateViewportId,
  setDataMetadata,
  setGradientTexture,
  setVolumeTexture,
  store,
  updateDataMetadata,
} from "shared/store";
import {
  defaultVolumeSettings,
  generateDataId,
  generateDocumentId,
  type DataId,
  type DataMetadata,
  type DocumentId,
  type VolumeDocument,
} from "shared/types/document";
import { defaultCamera, type ViewportState } from "shared/types/viewport";
import type { VolumeData, VolumeParser } from "shared/types/volume";
import {
  ClampToEdgeWrapping,
  Data3DTexture,
  LinearFilter,
  RedFormat,
  UnsignedByteType,
} from "three";
import { NRRDParser } from "./NRRDParser";

/** Registered parsers */
const parsers: VolumeParser[] = [new NRRDParser()];

function getParserForFile(filename: string): VolumeParser {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const parser = parsers.find((p) => p.extensions.includes(ext));
  if (!parser) throw new Error(`No parser available for .${ext} files`);
  return parser;
}

/**
 * Load a volume and create document/data in the new state structure.
 * Returns the document ID for binding to viewports.
 */
export async function loadVolumeDocument(
  url: string
): Promise<{ documentId: DocumentId; dataId: DataId }> {
  const parser = getParserForFile(url);

  // Generate IDs
  const documentId = generateDocumentId();
  const dataId = generateDataId();
  const name = url.split("/").pop() || "Volume";

  // Initialize data metadata as loading
  const initialMetadata: DataMetadata = {
    status: "loading",
    loadProgress: 0,
  };
  store.dispatch(setDataMetadata(dataId, initialMetadata));

  // Fetch and parse
  const response = await fetch(url);
  if (!response.ok) {
    store.dispatch(
      updateDataMetadata(dataId, {
        status: "error",
        errorMessage: `Failed to fetch: ${response.status} ${response.statusText}`,
      })
    );
    throw new Error(
      `Failed to fetch volume: ${response.status} ${response.statusText}`
    );
  }

  const buffer = await response.arrayBuffer();
  const volumeData = await parser.parse(buffer);

  // Create GPU texture and store in cache
  const texture = createVolumeTexture(volumeData.voxels, volumeData.shape);
  setVolumeTexture(dataId, texture);

  // Compute histogram
  const histogram = Array.from(computeHistogram(volumeData.voxels));
  logDebug(`Computed histogram (256 bins)`);

  // Update data metadata with loaded info
  store.dispatch(
    updateDataMetadata(dataId, {
      status: "loaded",
      loadProgress: 1,
      shape: volumeData.shape,
      voxelSize: volumeData.voxelSize,
      histogram,
      gradientStatus: {
        computing: true,
        progress: 0,
        stage: "Starting",
      },
    })
  );

  // Create the document
  const document: VolumeDocument = {
    id: documentId,
    type: "volume",
    name,
    parentId: null,
    dataId,
    settings: { ...defaultVolumeSettings },
    slicePositions: { x: 0.5, y: 0.5, z: 0.5 },
  };
  store.dispatch(addDocument(document));

  // Start async gradient computation
  startGradientComputation(dataId, volumeData);

  return { documentId, dataId };
}

/**
 * Create a viewport and bind it to a document.
 */
export function createViewportForDocument(
  documentId: DocumentId
): ViewportState {
  const viewportId = generateViewportId();
  const viewport: ViewportState = {
    id: viewportId,
    documentId,
    viewMode: "3d",
    camera: { ...defaultCamera },
  };
  store.dispatch(addViewport(viewport));
  return viewport;
}

/**
 * Convenience function to load a volume and create a viewport for it.
 */
export async function loadVolumeWithViewport(url: string): Promise<{
  documentId: DocumentId;
  dataId: DataId;
  viewportId: string;
}> {
  const { documentId, dataId } = await loadVolumeDocument(url);
  const viewport = createViewportForDocument(documentId);
  return { documentId, dataId, viewportId: viewport.id };
}

// Internal helpers

function createVolumeTexture(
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

function startGradientComputation(dataId: DataId, volumeData: VolumeData) {
  const gradientStartTime = performance.now();

  computeGradientMagnitudeAsync(
    volumeData.voxels,
    volumeData.shape,
    ({ progress, stage }) => {
      store.dispatch(
        updateDataMetadata(dataId, {
          gradientStatus: { computing: true, progress, stage },
        })
      );
    }
  )
    .then(({ texture }) => {
      const gradientTimeMs = performance.now() - gradientStartTime;
      logDebug(
        `Gradient computation completed in ${gradientTimeMs.toFixed(1)}ms`
      );
      setGradientTexture(dataId, texture);
      store.dispatch(
        updateDataMetadata(dataId, {
          gradientStatus: { computing: false, progress: 1, stage: "Complete" },
        })
      );
    })
    .catch((error) => {
      logError("Failed to compute gradient magnitude:", error);
      store.dispatch(
        updateDataMetadata(dataId, {
          gradientStatus: { computing: false, progress: 0, stage: "Failed" },
        })
      );
    });
}
