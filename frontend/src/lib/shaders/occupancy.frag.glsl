/**
 * Occupancy Grid Compute Shader
 *
 * Computes min/max density values for each macrocell in the volume.
 * This is used for empty-space skipping during ray marching.
 *
 * The 3D grid is stored as a 2D texture:
 * - Width: gridDims.x
 * - Height: gridDims.y * gridDims.z
 * - Mapping: pixel (px, py) -> cell (cx=px, cy=py%gy, cz=floor(py/gy))
 *
 * Output: RG = (minDensity, maxDensity)
 */

precision highp float;
precision highp sampler3D;

uniform sampler3D uVolume;
uniform vec3 uVolumeDims;    // Volume dimensions in voxels
uniform vec3 uGridDims;      // Occupancy grid dimensions in cells
uniform float uMacroSize;    // Voxels per cell in each dimension

void main() {
  // Decode cell coordinates from fragment position
  // gl_FragCoord.xy gives us pixel coordinates (0.5-offset)
  int px = int(gl_FragCoord.x);
  int py = int(gl_FragCoord.y);

  int gridY = int(uGridDims.y);

  int cx = px;
  int cy = py - (py / gridY) * gridY;  // py % gridY (GLSL ES doesn't have mod for int)
  int cz = py / gridY;

  // Calculate voxel bounds for this cell
  // Expand by 1 voxel on each side to account for trilinear interpolation
  // at cell boundaries - without this, samples at boundaries can blend in
  // values from neighboring cells that weren't included in min/max calculation
  int x0 = max(int(float(cx) * uMacroSize) - 1, 0);
  int y0 = max(int(float(cy) * uMacroSize) - 1, 0);
  int z0 = max(int(float(cz) * uMacroSize) - 1, 0);

  int x1 = min(int(float(cx + 1) * uMacroSize) + 1, int(uVolumeDims.x));
  int y1 = min(int(float(cy + 1) * uMacroSize) + 1, int(uVolumeDims.y));
  int z1 = min(int(float(cz + 1) * uMacroSize) + 1, int(uVolumeDims.z));

  // Initialize min/max
  float minVal = 1.0;
  float maxVal = 0.0;

  // Loop over all voxels in this macrocell
  for (int z = z0; z < z1; z++) {
    for (int y = y0; y < y1; y++) {
      for (int x = x0; x < x1; x++) {
        // Convert to normalized texture coordinates (sample at voxel center)
        vec3 uvw = (vec3(float(x), float(y), float(z)) + 0.5) / uVolumeDims;
        float density = texture(uVolume, uvw).r;

        minVal = min(minVal, density);
        maxVal = max(maxVal, density);
      }
    }
  }

  // Output min in R, max in G
  gl_FragColor = vec4(minVal, maxVal, 0.0, 1.0);
}
