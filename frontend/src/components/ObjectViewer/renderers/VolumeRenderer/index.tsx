import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  buildOccupancyGrid,
  disposeOccupancyGrid,
} from "shared/lib/occupancyGrid";
import {
  selectCropBox,
  selectMacroCellSize,
  selectVolumeById,
  setOccupancyGrid,
  useAppSelector,
  useVolumeTexture,
} from "shared/store";
import type { OccupancyGridState, VolumeId } from "shared/types";
import { BoxGeometry } from "three";
import { CropBoxHelper } from "../CropBoxHelper";
import { getVolumeScale } from "./lib";
import { VolumeMaterial } from "./VolumeMaterial";

const UNIT_CUBE_GEOMETRY = new BoxGeometry(1, 1, 1);

interface VolumeRendererProps {
  volumeId: VolumeId;
}

export function VolumeRenderer({ volumeId }: VolumeRendererProps) {
  const volume = useAppSelector((state) => selectVolumeById(state, volumeId));
  const texture = useVolumeTexture(volumeId);
  const macroCellSize = useAppSelector(selectMacroCellSize);
  const cropBox = useAppSelector(selectCropBox);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  // Track the current occupancy grid for cleanup
  const occupancyGridRef = useRef<OccupancyGridState | null>(null);

  const volumeScale = useMemo(() => getVolumeScale(volume), [volume]);

  // Build occupancy grid when volume texture is available or macro cell size changes
  useEffect(() => {
    if (!texture) return;

    // Dispose previous grid if it exists
    if (occupancyGridRef.current) {
      disposeOccupancyGrid(occupancyGridRef.current);
    }

    // Build new occupancy grid with current macro cell size
    const grid = buildOccupancyGrid(texture, volume.shape, gl, macroCellSize);
    occupancyGridRef.current = grid;

    // Store in texture cache
    setOccupancyGrid(volumeId, grid);

    invalidate();

    // Cleanup on unmount or when dependencies change
    return () => {
      if (occupancyGridRef.current) {
        disposeOccupancyGrid(occupancyGridRef.current);
        occupancyGridRef.current = null;
      }
    };
  }, [texture, volume.shape, volumeId, gl, macroCellSize, invalidate]);

  if (!volume) return null;

  return (
    <>
      <mesh geometry={UNIT_CUBE_GEOMETRY} scale={volumeScale}>
        <VolumeMaterial volumeId={volumeId} />
      </mesh>
      {cropBox.showBounds && <CropBoxHelper volumeScale={volumeScale} />}
    </>
  );
}
