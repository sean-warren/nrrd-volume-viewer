import { useMemo } from "react";
import * as THREE from "three";

interface AxisIndicatorProps {
  size?: number;
  position?: [number, number, number];
}

export function AxisIndicator({ size = 0.15, position = [-0.5, -0.5, -0.5] }: AxisIndicatorProps) {
  const { xLine, yLine, zLine } = useMemo(() => {
    const xPoints = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(size, 0, 0)];
    const yPoints = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, size, 0)];
    const zPoints = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, size)];

    const xGeo = new THREE.BufferGeometry().setFromPoints(xPoints);
    const yGeo = new THREE.BufferGeometry().setFromPoints(yPoints);
    const zGeo = new THREE.BufferGeometry().setFromPoints(zPoints);

    return {
      xLine: new THREE.Line(xGeo, new THREE.LineBasicMaterial({ color: "#ff0000" })),
      yLine: new THREE.Line(yGeo, new THREE.LineBasicMaterial({ color: "#00ff00" })),
      zLine: new THREE.Line(zGeo, new THREE.LineBasicMaterial({ color: "#0000ff" })),
    };
  }, [size]);

  return (
    <group position={position}>
      <primitive object={xLine} />
      <primitive object={yLine} />
      <primitive object={zLine} />
    </group>
  );
}
