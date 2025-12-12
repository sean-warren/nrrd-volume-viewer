import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  buildOccupancyGrid,
  disposeOccupancyGrid,
} from "shared/lib/occupancyGrid";
import {
  selectDataMetadata,
  selectDocumentById,
  selectMacroCellSize,
  setOccupancyGrid,
  useAppSelector,
  useVolumeTexture,
} from "shared/store";
import type { DocumentId, VolumeDocument } from "shared/types/document";
import type { OccupancyGridState } from "shared/types";
import { BoxGeometry } from "three";
import { CropBoxHelper } from "../CropBoxHelper";
import { getVolumeScale } from "./lib";
import { VolumeMaterial } from "./VolumeMaterial";

const UNIT_CUBE_GEOMETRY = new BoxGeometry(1, 1, 1);

interface VolumeRendererProps {
  documentId: DocumentId;
}

export function VolumeRenderer({ documentId }: VolumeRendererProps) {
  // Get document and its data
  const document = useAppSelector((state) =>
    selectDocumentById(state, documentId)
  ) as VolumeDocument | undefined;
  const dataId = document?.dataId;
  const dataMetadata = useAppSelector((state) =>
    dataId ? selectDataMetadata(state, dataId) : undefined
  );

  // GPU resources from cache
  const texture = useVolumeTexture(dataId);

  // Global rendering technique settings
  const macroCellSize = useAppSelector(selectMacroCellSize);

  // CropBox from document settings (per-object)
  const cropBox = document?.settings.cropBox;

  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  // Track the current occupancy grid for cleanup
  const occupancyGridRef = useRef<OccupancyGridState | null>(null);

  // Compute volume scale from data metadata
  const volumeScale = useMemo(() => {
    if (!dataMetadata?.shape || !dataMetadata?.voxelSize) {
      return [1, 1, 1] as [number, number, number];
    }
    return getVolumeScale({
      shape: dataMetadata.shape,
      voxelSize: dataMetadata.voxelSize,
    });
  }, [dataMetadata?.shape, dataMetadata?.voxelSize]);

  // Build occupancy grid when volume texture is available or macro cell size changes
  useEffect(() => {
    if (!texture || !dataMetadata?.shape || !dataId) return;

    // Dispose previous grid if it exists
    if (occupancyGridRef.current) {
      disposeOccupancyGrid(occupancyGridRef.current);
    }

    // Build new occupancy grid with current macro cell size
    const grid = buildOccupancyGrid(
      texture,
      dataMetadata.shape,
      gl,
      macroCellSize
    );
    occupancyGridRef.current = grid;

    // Store in GPU cache
    setOccupancyGrid(dataId, grid);

    invalidate();

    // Cleanup on unmount or when dependencies change
    return () => {
      if (occupancyGridRef.current) {
        disposeOccupancyGrid(occupancyGridRef.current);
        occupancyGridRef.current = null;
      }
    };
  }, [texture, dataMetadata?.shape, dataId, gl, macroCellSize, invalidate]);

  if (!document || !dataMetadata) return null;

  return (
    <>
      <mesh geometry={UNIT_CUBE_GEOMETRY} scale={volumeScale}>
        <VolumeMaterial documentId={documentId} />
      </mesh>
      {cropBox?.showBounds && (
        <CropBoxHelper volumeScale={volumeScale} cropBox={cropBox} />
      )}
    </>
  );
}
