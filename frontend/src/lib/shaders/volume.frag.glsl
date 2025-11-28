/**
 * Volume Rendering Fragment Shader
 *
 * Implements direct volume rendering using ray marching with front-to-back
 * alpha compositing. The volume is rendered as a unit cube [-0.5, 0.5]^3
 * centered at the origin.
 *
 * The rendering pipeline:
 * 1. Cast a ray from camera through each fragment
 * 2. Find where ray enters/exits the volume bounding box
 * 3. March along ray in small steps, sampling the 3D texture
 * 4. Map density values through transfer functions (color + opacity LUTs)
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

// ============================================================================
// UNIFORMS
// ============================================================================

// The 3D volume texture containing scalar density values (typically in red channel)
uniform sampler3D uVolume;

// Dimensions of the volume in voxels (e.g., 256x256x128)
// Used to calculate appropriate step size for ray marching
uniform vec3 uVolumeSize;

// Window/level controls for mapping density to display range
// Values below uWindowMin map to 0, above uWindowMax map to 1
uniform float uWindowMin;
uniform float uWindowMax;

// 1D lookup table (256x1 texture) mapping normalized density [0,1] to RGB color
uniform sampler2D uColorLUT;

// 1D lookup table (256x1 texture) mapping normalized density [0,1] to opacity
uniform sampler2D uOpacityLUT;

// Jitter method for reducing banding artifacts
// 0 = none, 1 = Wang hash, 2 = IGN (Interleaved Gradient Noise), 3 = hybrid
uniform int uJitterMethod;

// Step size multiplier for quality/performance tradeoff
// Lower = more samples, higher quality, slower. Higher = fewer samples, faster.
uniform float uStepSizeMultiplier;

// ============================================================================
// VARYINGS (from vertex shader)
// ============================================================================

// Fragment position in local/model space, interpolated across the cube face
varying vec3 vLocalPosition;

// Camera position transformed into local/model space
// Pre-computed in vertex shader to avoid per-fragment matrix inverse
varying vec3 vCameraLocal;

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
// MAIN
// ============================================================================

void main() {
  // Define the volume bounding box as a unit cube centered at origin
  vec3 boxMin = vec3(-0.5);
  vec3 boxMax = vec3(0.5);

  // Construct the ray from camera through this fragment
  // rayOrigin: camera position in local space (from vertex shader)
  // rayDir: direction from camera to fragment position, normalized
  vec3 rayOrigin = vCameraLocal;
  vec3 rayDir = normalize(vLocalPosition - rayOrigin);

  // Find where the ray intersects the volume bounding box
  // tHit.x = distance to entry point, tHit.y = distance to exit point
  vec2 tHit = intersectBox(rayOrigin, rayDir, boxMin, boxMax);

  // Discard if ray misses the box (tNear > tFar) or box is behind camera (tFar < 0)
  if (tHit.x > tHit.y || tHit.y < 0.0) {
    discard;
  }

  // If camera is inside the volume (tNear < 0), start at camera position (t=0)
  // Otherwise start at the entry point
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
  float dt = dtBase * uStepSizeMultiplier;

  // ----------------------------------------
  // Apply jitter to reduce banding artifacts
  // ----------------------------------------
  // Jittering offsets the ray start by a random fraction of the step size.
  // This breaks up the regular sampling pattern that causes visible parallel planes,
  // converting structured aliasing into less noticeable noise.
  float jitter = getJitter(gl_FragCoord.xy, uJitterMethod);
  tStart += jitter * dt;

  // ----------------------------------------
  // Ray marching loop with front-to-back compositing
  // ----------------------------------------

  // Accumulated color and opacity (starts fully transparent)
  vec4 accumulatedColor = vec4(0.0);

  // Current position along the ray (parametric distance from origin)
  float t = tStart;

  int maxSteps = int(floor(2048.0 / uStepSizeMultiplier));
  // Main ray marching loop
  // Note: GLSL requires constant loop bounds, so we use 1024 as max
  // and break early based on actual conditions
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

    // Sample the volume texture at this position
    // We use the red channel (.r) for scalar density data
    float density = texture(uVolume, texCoord).r;

    // ----------------------------------------
    // Transfer function application
    // ----------------------------------------

    // Window/level: remap density from [windowMin, windowMax] to [0, 1]
    // This allows adjusting contrast and brightness of the volume
    // TODO: Currently bypassed - uncomment to enable window leveling
    // float windowedValue = clamp((density - uWindowMin) / (uWindowMax - uWindowMin), 0.0, 1.0);
    float windowedValue = density;

    // Sample transfer function lookup tables
    // LUT coordinate: x = normalized density, y = 0.5 (middle of 1-pixel height)
    vec2 lutCoord = vec2(windowedValue, 0.5);
    vec3 color = texture(uColorLUT, lutCoord).rgb;   // RGB color for this density
    float opacity = texture(uOpacityLUT, lutCoord).r; // Opacity for this density

    // ----------------------------------------
    // Opacity correction (Beer-Lambert law)
    // ----------------------------------------
    // The sampled opacity assumes a certain "thickness" of material.
    // If our step size differs from the base, we need to adjust.
    // This ensures consistent appearance regardless of step size.
    // Formula: correctedAlpha = 1 - (1 - alpha)^(dt/dtBase)
    float correctedAlpha = 1.0 - pow(1.0 - opacity, dt / dtBase);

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
    t += dt;
  }

  // Discard nearly-transparent pixels to avoid cluttering the depth buffer
  // and improve blending with other scene objects
  if (accumulatedColor.a < MIN_ALPHA_THRESHOLD) {
    discard;
  }

  // Output final accumulated color with alpha
  gl_FragColor = accumulatedColor;
}