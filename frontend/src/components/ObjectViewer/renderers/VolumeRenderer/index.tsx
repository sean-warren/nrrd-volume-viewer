import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  buildOccupancyGrid,
  disposeOccupancyGrid,
} from "shared/lib/occupancyGrid";
import { useVolumeStore } from "shared/store/volumeStore";
import type { OccupancyGridState, VolumeId } from "shared/types";
import { BoxGeometry } from "three";
import { getVolumeScale } from "./lib";
import { VolumeMaterial } from "./VolumeMaterial";

const UNIT_CUBE_GEOMETRY = new BoxGeometry(1, 1, 1);

interface VolumeRendererProps {
  volumeId: VolumeId;
}

export function VolumeRenderer({ volumeId }: VolumeRendererProps) {
  const volume = useVolumeStore((state) => state.volumes[volumeId]);
  const updateVolume = useVolumeStore((state) => state.updateVolume);
  const macroCellSize = useVolumeStore(
    (state) => state.renderingSettings.macroCellSize
  );
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  // Track the current occupancy grid for cleanup
  const occupancyGridRef = useRef<OccupancyGridState | null>(null);

  const volumeScale = useMemo(() => getVolumeScale(volume), [volume]);

  // Build occupancy grid when volume texture is available or macro cell size changes
  useEffect(() => {
    if (!volume.texture) return;

    // Dispose previous grid if it exists
    if (occupancyGridRef.current) {
      disposeOccupancyGrid(occupancyGridRef.current);
    }

    // Build new occupancy grid with current macro cell size
    const grid = buildOccupancyGrid(
      volume.texture,
      volume.shape,
      gl,
      macroCellSize
    );
    occupancyGridRef.current = grid;

    // Update volume state with the new grid
    updateVolume(volumeId, { occupancyGrid: grid });

    invalidate();

    // Cleanup on unmount or when dependencies change
    return () => {
      if (occupancyGridRef.current) {
        disposeOccupancyGrid(occupancyGridRef.current);
        occupancyGridRef.current = null;
      }
    };
  }, [
    volume.texture,
    volume.shape,
    volumeId,
    gl,
    macroCellSize,
    updateVolume,
    invalidate,
  ]);

  return (
    <mesh geometry={UNIT_CUBE_GEOMETRY} scale={volumeScale}>
      <VolumeMaterial volume={volume} />
    </mesh>
  );
}
