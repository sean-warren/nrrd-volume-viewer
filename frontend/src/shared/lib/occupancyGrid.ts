/**
 * Occupancy Grid Generation
 *
 * Computes a 3D grid of min/max density values for empty-space skipping.
 * Uses WebGL render-to-texture to keep all computation GPU-resident.
 *
 * The grid is stored as a 2D texture with flattened z-slices:
 * - Width: gridDims.x
 * - Height: gridDims.y * gridDims.z
 * - Format: RG (R=min, G=max)
 */

import type { OccupancyGridState as OccupancyGrid } from "shared/types";
import {
  Data3DTexture,
  FloatType,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import occupancyFragmentShader from "./shaders/occupancy.frag.glsl?raw";

export const DEFAULT_MACRO_SIZE = 16;

const occupancyVertexShader = `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * Build a min/max occupancy grid for the given volume texture.
 *
 * @param volumeTexture - The 3D volume texture
 * @param volumeShape - Volume dimensions [x, y, z] in voxels
 * @param renderer - WebGL renderer to use for the compute pass
 * @param macroSize - Voxels per cell (default 16)
 * @returns OccupancyGrid with texture and metadata
 */
export function buildOccupancyGrid(
  volumeTexture: Data3DTexture,
  volumeShape: [number, number, number],
  renderer: WebGLRenderer,
  macroSize: number = DEFAULT_MACRO_SIZE
): OccupancyGrid {
  // Calculate grid dimensions
  const gridDims: [number, number, number] = [
    Math.ceil(volumeShape[0] / macroSize),
    Math.ceil(volumeShape[1] / macroSize),
    Math.ceil(volumeShape[2] / macroSize),
  ];

  // Create render target (2D texture with flattened z)
  const targetWidth = gridDims[0];
  const targetHeight = gridDims[1] * gridDims[2];

  const renderTarget = new WebGLRenderTarget(targetWidth, targetHeight, {
    format: RGBAFormat,
    type: FloatType,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    generateMipmaps: false,
  });

  // Create fullscreen quad geometry (clip space -1 to 1)
  const geometry = new PlaneGeometry(2, 2);

  // Create shader material for compute pass
  const material = new ShaderMaterial({
    vertexShader: occupancyVertexShader,
    fragmentShader: occupancyFragmentShader,
    uniforms: {
      uVolume: { value: volumeTexture },
      uVolumeDims: { value: new Vector3(...volumeShape) },
      uGridDims: { value: new Vector3(...gridDims) },
      uMacroSize: { value: macroSize },
    },
  });

  // Set up scene with fullscreen quad
  const scene = new Scene();
  const mesh = new Mesh(geometry, material);
  scene.add(mesh);

  // Orthographic camera for fullscreen rendering
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // Save current renderer state
  const currentRenderTarget = renderer.getRenderTarget();
  const currentViewport = renderer.getViewport(new Vector4());

  // Render to our target
  renderer.setRenderTarget(renderTarget);
  renderer.setViewport(0, 0, targetWidth, targetHeight);
  renderer.render(scene, camera);

  // Restore renderer state
  renderer.setRenderTarget(currentRenderTarget);
  renderer.setViewport(currentViewport);

  // Clean up temporary objects
  geometry.dispose();
  material.dispose();

  return {
    texture: renderTarget,
    gridDims,
    macroSize,
  };
}

/**
 * Dispose of an occupancy grid and free GPU resources.
 */
export function disposeOccupancyGrid(grid: OccupancyGrid): void {
  grid.texture.dispose();
}
