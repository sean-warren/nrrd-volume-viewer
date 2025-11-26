import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { COLORMAP_INDEX, NOISE_TYPE_INDEX } from "../lib/constants";
import { volumeFragmentShader, volumeVertexShader } from "../lib/volumeShader";
import type { ColormapType, CropBox, NoiseType, SlicePlane } from "../types/volume";

interface VolumeRendererProps {
  texture3D: THREE.Data3DTexture | null;
  opacity: number;
  colormap: ColormapType;
  jitter: number;
  noiseType: NoiseType;
  windowMin: number;
  windowMax: number;
  stepMultiplier: number;
  isosurface: boolean;
  cropBox: CropBox;
  slicePlane: SlicePlane;
  orthographic?: boolean;
}

function createUniforms(texture: THREE.Data3DTexture | null) {
  return {
    uVolume: { value: texture },
    uThreshold: { value: 0.1 },
    uOpacity: { value: 1.0 },
    uSteps: { value: 200 },
    uColormap: { value: 1 },
    uJitter: { value: 1.0 },
    uNoiseType: { value: 1 },
    uWindowMin: { value: 0 },
    uWindowMax: { value: 1 },
    uStepMultiplier: { value: 1.0 },
    uIsosurface: { value: false },
    uCropEnabled: { value: false },
    uCropCenter: { value: new THREE.Vector3(0, 0, 0) },
    uCropSize: { value: new THREE.Vector3(0.5, 0.5, 0.5) },
    uCropRotation: { value: new THREE.Matrix3() },
    uSliceEnabled: { value: false },
    uSliceAxis: { value: 2 },
    uSlicePosition: { value: 0 },
    uSliceFullPlane: { value: false },
    uOrthographic: { value: false },
  };
}

export function VolumeRenderer({
  texture3D,
  opacity,
  colormap,
  jitter,
  noiseType,
  windowMin,
  windowMax,
  stepMultiplier,
  isosurface,
  cropBox,
  slicePlane,
  orthographic = false,
}: VolumeRendererProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const uniformsRef = useRef(createUniforms(texture3D));

  // Update uniforms every frame via ref (no React re-renders)
  useFrame(() => {
    const mat = materialRef.current;
    if (!mat) return;

    const u = mat.uniforms;

    // Update texture if changed
    if (u.uVolume.value !== texture3D) {
      u.uVolume.value = texture3D;
    }

    // Update all uniforms from props
    u.uOpacity.value = opacity;
    u.uColormap.value = COLORMAP_INDEX[colormap];
    u.uJitter.value = jitter;
    u.uNoiseType.value = NOISE_TYPE_INDEX[noiseType];
    u.uWindowMin.value = windowMin;
    u.uWindowMax.value = windowMax;
    u.uStepMultiplier.value = stepMultiplier;
    u.uIsosurface.value = isosurface;

    // Crop box
    u.uCropEnabled.value = cropBox.enabled;
    u.uCropCenter.value.set(...cropBox.center);
    u.uCropSize.value.set(...cropBox.size);

    // Compute crop rotation matrix from quaternion
    const q = new THREE.Quaternion(...cropBox.quaternion);
    const mat4 = new THREE.Matrix4().makeRotationFromQuaternion(q);
    u.uCropRotation.value.setFromMatrix4(mat4).invert();

    // Slice plane
    u.uSliceEnabled.value = slicePlane.enabled;
    u.uSliceAxis.value = slicePlane.axis;
    u.uSlicePosition.value = slicePlane.position;
    u.uSliceFullPlane.value = slicePlane.fullPlane;

    // Orthographic
    u.uOrthographic.value = orthographic;
  });

  if (!texture3D) {
    return null;
  }

  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <shaderMaterial
        ref={materialRef}
        key={texture3D.uuid}
        vertexShader={volumeVertexShader}
        fragmentShader={volumeFragmentShader}
        uniforms={uniformsRef.current}
        transparent={true}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
