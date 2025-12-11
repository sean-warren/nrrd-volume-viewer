/**
 * Volume Rendering Fragment Shader (Orthographic)
 *
 * Implements direct volume rendering using ray marching with front-to-back
 * alpha compositing. The volume is rendered as a unit cube [-0.5, 0.5]^3
 * centered at the origin.
 *
 * The rendering pipeline:
 * 1. Cast parallel rays through each fragment (orthographic projection)
 * 2. Find where ray enters/exits the volume bounding box
 * 3. March along ray in small steps, sampling the 3D texture
 * 4. Map density values through transfer function (combined color + opacity LUT)
 * 5. Composite samples front-to-back until ray exits or opacity saturates
 */

precision highp float;
precision highp sampler3D;
precision highp sampler2D;

// ============================================================================
// CONSTANTS
// ============================================================================

// Stop ray marching when accumulated alpha reaches this value.
// Prevents wasted computation when the pixel is already opaque.
const float EARLY_TERMINATION_THRESHOLD = 0.98;

// Pixels with alpha below this are discarded (treated as fully transparent).
// Helps with depth sorting and avoids rendering nearly-invisible fragments.
const float MIN_ALPHA_THRESHOLD = 0.005;

// Debug visualization: distance from cell edge to draw grid lines (in cell-local [0,1] space)
const float DEBUG_EDGE_THRESHOLD = 0.05;

// Debug visualization: opacity for skipped vs sampled cell grid lines
const float DEBUG_ALPHA_SKIP = 0.02;
const float DEBUG_ALPHA_SAMPLE = 0.06;

// ============================================================================
// UNIFORMS
// ============================================================================

// The 3D volume texture containing scalar density values (typically in red channel)
uniform sampler3D uVolume;

// Dimensions of the volume in voxels (e.g., 256x256x128)
// Used to calculate appropriate step size for ray marching
uniform vec3 uVolumeSize;

// Transfer function range: density values outside [uRangeMin, uRangeMax] are transparent
uniform float uRangeMin;
uniform float uRangeMax;

// 1D lookup table (256x1 texture) mapping normalized density [0,1] to RGBA
// RGB = color, A = opacity
uniform sampler2D uTransferFunction;

// Jitter method for reducing banding artifacts
// 0 = none, 1 = Wang hash, 2 = IGN (Interleaved Gradient Noise), 3 = hybrid
uniform int uJitterMethod;

// Step size multiplier for quality/performance tradeoff
// Lower = more samples, higher quality, slower. Higher = fewer samples, faster.
uniform float uStepSizeMultiplier;

// ============================================================================
// OCCUPANCY GRID UNIFORMS (empty-space skipping)
// ============================================================================

// 2D texture storing min/max density per macrocell (R=min, G=max)
// 3D grid flattened: height = gridDims.y * gridDims.z
uniform sampler2D uOccupancyGrid;

// Grid dimensions in macrocells [x, y, z]
uniform vec3 uOccupancyGridDims;

// Voxels per macrocell in each dimension
uniform float uMacroSize;

// Whether to use occupancy grid for empty-space skipping
uniform bool uUseOccupancyGrid;

// Debug mode: 0 = off, 1 = show skipped cells (red) and unskipped cells (green)
uniform int uOccupancyDebugMode;

// ============================================================================
// ADAPTIVE STEPPING UNIFORMS (gradient-based step sizing)
// ============================================================================

// 3D texture storing normalized gradient magnitude [0, 1] per voxel
uniform sampler3D uGradientMagnitude;

// Whether to use gradient-based adaptive step sizing
uniform bool uUseAdaptiveStepping;

// Adaptive step size range (as multipliers of base step size)
// High gradient = small steps (detail), low gradient = large steps (speed)
const float ADAPTIVE_MIN_STEP = 0.25;  // For high-gradient regions
const float ADAPTIVE_MAX_STEP = 2.0;  // For low-gradient regions

// ============================================================================
// CROP BOX UNIFORMS
// ============================================================================

// Whether to clip volume to crop box
uniform bool uCropBoxEnabled;

// Crop box bounds in texture space [0, 1]
uniform vec3 uCropBoxMin;
uniform vec3 uCropBoxMax;

// ============================================================================
// VARYINGS (from vertex shader)
// ============================================================================

// Fragment position in local/model space, interpolated across the cube face
varying vec3 vLocalPosition;

// Ray direction in local space (parallel for orthographic projection)
varying vec3 vRayDirLocal;

// ============================================================================
// RAY-BOX INTERSECTION
// ============================================================================

/**
 * Calculates ray-AABB intersection using the slab method.
 *
 * The slab method treats the box as the intersection of 3 pairs of parallel
 * planes (slabs). For each axis, we compute where the ray enters and exits
 * that slab, then find the overlap of all three slabs.
 *
 * @param rayOrigin - Starting point of the ray
 * @param rayDir - Normalized direction of the ray
 * @param boxMin - Minimum corner of the axis-aligned bounding box
 * @param boxMax - Maximum corner of the axis-aligned bounding box
 * @return vec2(tNear, tFar) - Entry and exit distances along the ray
 *         If tNear > tFar, the ray misses the box entirely
 */
vec2 intersectBox(vec3 rayOrigin, vec3 rayDir, vec3 boxMin, vec3 boxMax) {
  // Precompute inverse direction to replace division with multiplication
  vec3 invDir = 1.0 / rayDir;

  // Calculate intersection distances with each pair of planes
  // t0 = distances to the "min" planes, t1 = distances to the "max" planes
  vec3 t0 = (boxMin - rayOrigin) * invDir;
  vec3 t1 = (boxMax - rayOrigin) * invDir;

  // Handle rays pointing in negative directions by swapping min/max
  // After this, tmin has entry distances, tmax has exit distances
  vec3 tmin = min(t0, t1);
  vec3 tmax = max(t0, t1);

  // Ray enters box when it has entered ALL slabs (maximum of entry distances)
  float tNear = max(max(tmin.x, tmin.y), tmin.z);

  // Ray exits box when it exits ANY slab (minimum of exit distances)
  float tFar = min(min(tmax.x, tmax.y), tmax.z);

  return vec2(tNear, tFar);
}

// ============================================================================
// JITTERING FUNCTIONS
// ============================================================================

/**
 * Converts 2D screen coordinates to a seed for Wang hash.
 */
float wangHashJitter(vec2 fragCoord) {
  uint seed = uint(fragCoord.x) + uint(fragCoord.y) * 8192u;
  seed = (seed ^ 61u) ^ (seed >> 16u);
  seed *= 9u;
  seed = seed ^ (seed >> 4u);
  seed *= 0x27d4eb2du;
  seed = seed ^ (seed >> 15u);
  return float(seed) / 4294967295.0;
}

/**
 * Interleaved Gradient Noise (IGN) by Jorge Jimenez.
 * Produces a well-distributed noise pattern that's less structured
 * than simple hash functions. Good for temporal stability.
 * Returns a value in [0, 1].
 */
float interleavedGradientNoise(vec2 fragCoord) {
  vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
  return fract(magic.z * fract(dot(fragCoord, magic.xy)));
}

/**
 * Hybrid jitter combining Wang hash and IGN.
 * Wang hash provides good randomness, IGN provides good distribution.
 * The combination reduces both structured patterns and clustering.
 */
float hybridJitter(vec2 fragCoord) {
  float wang = wangHashJitter(fragCoord);
  float ign = interleavedGradientNoise(fragCoord);
  // Mix both sources - IGN for base, Wang for variation
  return fract(ign + wang * 0.5);
}

/**
 * Get jitter value based on selected method.
 * Returns a value in [0, 1] to offset the ray start position.
 */
float getJitter(vec2 fragCoord, int method) {
  if (method == 1) {
    return wangHashJitter(fragCoord);
  } else if (method == 2) {
    return interleavedGradientNoise(fragCoord);
  } else if (method == 3) {
    return hybridJitter(fragCoord);
  }
  return 0.0;
}

// ============================================================================
// OCCUPANCY GRID FUNCTIONS
// ============================================================================

/**
 * Sample the occupancy grid to get min/max density for a macrocell.
 *
 * @param cellCoord - Integer cell coordinates [0, gridDims)
 * @return vec2(min, max) density values in this cell
 */
vec2 sampleOccupancyGrid(ivec3 cellCoord) {
  // Clamp to valid range
  cellCoord = clamp(cellCoord, ivec3(0), ivec3(uOccupancyGridDims) - 1);

  // Map 3D cell to 2D texture coordinate
  // Layout: width = gridDims.x, height = gridDims.y * gridDims.z
  // pixel (px, py) = (cx, cy + cz * gridDims.y)
  float px = float(cellCoord.x) + 0.5;
  float py = float(cellCoord.y) + float(cellCoord.z) * uOccupancyGridDims.y + 0.5;

  vec2 uv = vec2(px / uOccupancyGridDims.x, py / (uOccupancyGridDims.y * uOccupancyGridDims.z));

  return texture(uOccupancyGrid, uv).rg;
}

/**
 * Compute the t value where the ray exits the current macrocell.
 *
 * @param pos - Current position in local space [-0.5, 0.5]
 * @param rayDir - Ray direction
 * @param cellSize - Size of one macrocell in local space
 * @return t value to add to reach next cell boundary
 */
float computeCellExitT(vec3 pos, vec3 rayDir, vec3 cellSize) {
  // Convert to texture space [0, 1]
  vec3 texPos = pos + 0.5;

  // Current cell indices
  vec3 cell = floor(texPos / cellSize);

  // Cell boundaries in texture space
  vec3 cellMin = cell * cellSize;
  vec3 cellMax = (cell + 1.0) * cellSize;

  // Distance to each boundary
  vec3 invDir = 1.0 / rayDir;
  vec3 tMin = (cellMin - texPos) * invDir;
  vec3 tMax = (cellMax - texPos) * invDir;

  // We want the exit distance (positive direction)
  vec3 tExit = mix(tMin, tMax, step(0.0, rayDir));

  // Take the minimum positive exit distance
  float tCell = min(min(tExit.x, tExit.y), tExit.z);

  // Add small epsilon to ensure we cross the boundary
  return max(tCell, 0.0) + 0.000001;
}

// ============================================================================
// MAIN
// ============================================================================

void main() {
  // Define the volume bounding box as a unit cube centered at origin
  vec3 boxMin = vec3(-0.5);
  vec3 boxMax = vec3(0.5);

  // If crop box is enabled, use crop box bounds instead
  // Convert from texture space [0,1] to local space [-0.5, 0.5]
  if (uCropBoxEnabled) {
    boxMin = uCropBoxMin - 0.5;
    boxMax = uCropBoxMax - 0.5;
  }

  // Orthographic projection: parallel rays starting at fragment position
  vec3 rayOrigin = vLocalPosition;
  vec3 rayDir = vRayDirLocal;

  // Find where the ray intersects the volume bounding box
  // tHit.x = distance to entry point, tHit.y = distance to exit point
  vec2 tHit = intersectBox(rayOrigin, rayDir, boxMin, boxMax);

  // Discard if ray misses the box (tNear > tFar) or box is behind camera (tFar < 0)
  if (tHit.x > tHit.y || tHit.y < 0.0) {
    discard;
  }

  // Start at entry point (tNear), or at origin if already inside (tNear < 0)
  float tStart = max(tHit.x, 0.0);
  float tEnd = tHit.y;

  // ----------------------------------------
  // Calculate step size for ray marching
  // ----------------------------------------
  // Use the largest volume dimension to determine base step size.
  // This ensures we sample at least once per voxel along any axis.
  float maxDim = max(max(uVolumeSize.x, uVolumeSize.y), uVolumeSize.z);

  // Base step size: 1/maxDim means one step per voxel (in normalized coords)
  float dtBase = 1.0 / maxDim;

  // Actual step size scaled by multiplier for quality/performance tradeoff
  // Lower multiplier = more samples (higher quality), higher = fewer samples (faster)
  // When adaptive stepping is ON, step size varies per-sample so use dtBase for jitter
  // When adaptive stepping is OFF, use the actual constant step size
  float dt = uUseAdaptiveStepping ? dtBase : dtBase * uStepSizeMultiplier;

  // ----------------------------------------
  // Apply jitter to reduce banding artifacts
  // ----------------------------------------
  // Jitter offsets the ray start by a random fraction of the step size.
  // This breaks up the regular sampling pattern that causes visible banding,
  // converting structured aliasing into less noticeable noise.
  // For adaptive stepping, use dtBase; otherwise use the actual step size dt.
  float jitter = getJitter(gl_FragCoord.xy, uJitterMethod);
  float tJittered = tStart + jitter * dt;

  // ----------------------------------------
  // Ray marching loop with front-to-back compositing
  // ----------------------------------------

  // Accumulated color and opacity (starts fully transparent)
  vec4 accumulatedColor = vec4(0.0);

  // Current position along the ray - start at jittered position
  float t = tJittered;

  // Precompute macrocell size in local/texture space for occupancy grid
  vec3 cellSize = uMacroSize / uVolumeSize;

  int maxSteps = int(floor(2048.0 / uStepSizeMultiplier)); // max texture size is 2048
  // Main ray marching loop
  for (int i = 0; i < maxSteps; i++) {
    // Exit conditions:
    // 1. Exited the volume (ray passed through)
    if (t >= tEnd) break;
    // 2. Accumulated enough opacity (early termination optimization)
    if (accumulatedColor.a >= EARLY_TERMINATION_THRESHOLD) break;

    // Calculate current sample position in local space [-0.5, 0.5]
    vec3 pos = rayOrigin + rayDir * t;

    // Convert to texture coordinates [0, 1] for sampling
    // Local space is [-0.5, 0.5], texture space is [0, 1]
    vec3 texCoord = pos + 0.5;

    // ----------------------------------------
    // Empty-space skipping via occupancy grid
    // ----------------------------------------
    if (uUseOccupancyGrid) {
      // Compute which macrocell we're in
      ivec3 cellCoord = ivec3(floor(texCoord / cellSize));

      // Sample min/max density for this cell
      vec2 minMax = sampleOccupancyGrid(cellCoord);

      // Check if this cell can contribute to the image:
      // If the entire cell's density range falls outside [rangeMin, rangeMax],
      // the transfer function will map everything to zero opacity -> skip
      bool shouldSkip = minMax.y <= uRangeMin || minMax.x >= uRangeMax;

      // Debug visualization
      if (uOccupancyDebugMode > 0) {
        // Check if we're at a cell boundary (for grid lines)
        vec3 cellLocalPos = fract(texCoord / cellSize);
        float edgeDist = min(min(
          min(cellLocalPos.x, 1.0 - cellLocalPos.x),
          min(cellLocalPos.y, 1.0 - cellLocalPos.y)),
          min(cellLocalPos.z, 1.0 - cellLocalPos.z)
        );
        bool atEdge = edgeDist < DEBUG_EDGE_THRESHOLD;

        if (uOccupancyDebugMode == 1 && atEdge) {
          float debugAlpha = shouldSkip ? DEBUG_ALPHA_SKIP : DEBUG_ALPHA_SAMPLE;
          vec3 gridColor = shouldSkip ? vec3(1.0, 0.3, 0.3) : vec3(0.3, 1.0, 0.3);
          accumulatedColor.rgb += (1.0 - accumulatedColor.a) * debugAlpha * gridColor;
          accumulatedColor.a += (1.0 - accumulatedColor.a) * debugAlpha;
        }
      }

      if (shouldSkip) {
        // Skip to just past the cell boundary
        float tAfterSkip = t + computeCellExitT(pos, rayDir, cellSize);

        // Add small jitter offset to break up banding at cell boundaries.
        // Using a fraction of the step ensures we stay close to the boundary
        // (to capture surface detail) while still varying sample depths
        // between neighboring pixels for anti-banding.
        t = tAfterSkip + jitter * dt;
        continue;
      }
    }

    // Sample the volume texture at this position
    // We use the red channel (.r) for scalar density data
    float density = texture(uVolume, texCoord).r;

    // ----------------------------------------
    // Adaptive step sizing based on gradient magnitude
    // ----------------------------------------
    // High gradient regions (edges/surfaces) get smaller steps for detail
    // Low gradient regions (homogeneous areas) get larger steps for speed
    // When adaptive stepping is enabled, it overrides the manual step size setting
    //
    // We use quantized step multipliers (0.5, 1, 2, 4) to maintain better
    // coherence with the jittered lattice - samples stay closer to lattice points.
    float currentStep = dt;
    if (uUseAdaptiveStepping) {
      float gradMag = texture(uGradientMagnitude, texCoord).r;

      // Quantize to discrete step multipliers for lattice coherence
      // High gradient (>0.3) -> 0.5x, medium -> 1x, low (<0.1) -> 2x or 4x
      float stepMult;
      if (gradMag > 0.3) {
        stepMult = ADAPTIVE_MIN_STEP;  // 0.25 - finest detail
      } else if (gradMag > 0.15) {
        stepMult = 0.5;
      } else if (gradMag > 0.05) {
        stepMult = 1.0;
      } else {
        stepMult = ADAPTIVE_MAX_STEP;  // 4.0 - fastest in flat regions
      }
      currentStep = dtBase * stepMult;
    }

    // ----------------------------------------
    // Transfer function application
    // ----------------------------------------

    // Window/level: remap density from [windowMin, windowMax] to [0, 1]
    // This allows adjusting contrast and brightness of the volume
    // TODO: Currently bypassed - uncomment to enable window leveling
    // float windowedValue = clamp((density - uRangeMin) / (uRangeMax - uRangeMin), 0.0, 1.0);
    float windowedValue = density;

    // Sample transfer function lookup table (RGBA: color + opacity)
    // LUT coordinate: x = normalized density, y = 0.5 (middle of 1-pixel height)
    vec2 lutCoord = vec2(windowedValue, 0.5);
    vec4 transferFuncSample = texture(uTransferFunction, lutCoord);
    vec3 color = transferFuncSample.rgb;
    float opacity = transferFuncSample.a;

    // ----------------------------------------
    // Opacity correction (Beer-Lambert law)
    // ----------------------------------------
    // The sampled opacity assumes a certain "thickness" of material.
    // If our step size differs from the base, we need to adjust.
    // This ensures consistent appearance regardless of step size.
    // Formula: correctedAlpha = 1 - (1 - alpha)^(currentStep/dtBase)
    float correctedAlpha = 1.0 - pow(1.0 - opacity, currentStep / dtBase);

    // ----------------------------------------
    // Front-to-back alpha compositing
    // ----------------------------------------
    // Standard Porter-Duff "over" operator, accumulating front-to-back:
    //   C_out = C_in + (1 - A_in) * A_sample * C_sample
    //   A_out = A_in + (1 - A_in) * A_sample
    //
    // (1 - accumulatedColor.a) is the remaining "transparency" that this
    // sample can contribute through
    accumulatedColor.rgb += (1.0 - accumulatedColor.a) * correctedAlpha * color;
    accumulatedColor.a += (1.0 - accumulatedColor.a) * correctedAlpha;

    // Advance along the ray
    t += currentStep;
  }

  // Discard nearly-transparent pixels to avoid cluttering the depth buffer
  // and improve blending with other scene objects
  if (accumulatedColor.a < MIN_ALPHA_THRESHOLD) {
    discard;
  }

  // Output final accumulated color with alpha
  gl_FragColor = accumulatedColor;
}
