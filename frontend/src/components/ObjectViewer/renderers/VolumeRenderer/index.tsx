import { useMemo } from "react";
import { useVolumeStore } from "store/volumeStore";
import { BoxGeometry } from "three";
import type { VolumeId } from "types";
import { getVolumeScale, useVolumeMaterial } from "./lib";

const UNIT_CUBE_GEOMETRY = new BoxGeometry(1, 1, 1);

interface VolumeRendererProps {
  volumeId: VolumeId;
}

export function VolumeRenderer({ volumeId }: VolumeRendererProps) {
  const volume = useVolumeStore((state) => state.volumes[volumeId]);

  const material = useVolumeMaterial(volume);
  const volumeScale = useMemo(() => getVolumeScale(volume), [volume]);

  if (!material) return null;

  return (
    <mesh
      geometry={UNIT_CUBE_GEOMETRY}
      material={material}
      scale={volumeScale}
    />
  );
}
