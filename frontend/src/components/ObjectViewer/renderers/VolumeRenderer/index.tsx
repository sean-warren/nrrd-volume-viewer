import { useMemo } from "react";
import { useVolumeStore } from "store/volumeStore";
import { BoxGeometry } from "three";
import type { VolumeId } from "types";
import { getVolumeScale } from "./lib";
import { VolumeMaterial } from "./VolumeMaterial";

const UNIT_CUBE_GEOMETRY = new BoxGeometry(1, 1, 1);

interface VolumeRendererProps {
  volumeId: VolumeId;
}

export function VolumeRenderer({ volumeId }: VolumeRendererProps) {
  const volume = useVolumeStore((state) => state.volumes[volumeId]);

  const volumeScale = useMemo(() => getVolumeScale(volume), [volume]);

  return (
    <mesh geometry={UNIT_CUBE_GEOMETRY} scale={volumeScale}>
      <VolumeMaterial volume={volume} />
    </mesh>
  );
}
