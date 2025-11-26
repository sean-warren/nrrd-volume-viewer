export const volumeVertexShader = /* glsl */ `
uniform bool uOrthographic;

varying vec3 vOrigin;
varying vec3 vDirection;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

  if (uOrthographic) {
    // Orthographic: parallel rays in view direction
    // Ray origin is at the vertex position projected back along view direction
    vec3 viewDir = vec3(modelViewMatrix[0][2], modelViewMatrix[1][2], modelViewMatrix[2][2]);
    vec3 localViewDir = normalize(vec3(inverse(modelMatrix) * vec4(viewDir, 0.0)));
    vDirection = -localViewDir;
    // Origin is the vertex position offset back along view direction
    vOrigin = position - vDirection * 10.0;
  } else {
    // Perspective: rays diverge from camera position
    vOrigin = vec3(inverse(modelMatrix) * vec4(cameraPosition, 1.0));
    vDirection = position - vOrigin;
  }

  gl_Position = projectionMatrix * mvPosition;
}
`;

export const volumeFragmentShader = /* glsl */ `
precision highp float;
precision highp sampler3D;

uniform sampler3D uVolume;
uniform float uThreshold;
uniform float uOpacity;
uniform float uSteps;
uniform int uColormap; // 0 = grayscale, 1 = turbo
uniform float uJitter; // 0 = no jitter, 1 = full jitter for banding correction
uniform int uNoiseType; // 0 = hash, 1 = IGN
uniform float uWindowMin; // lower window limit (0-1)
uniform float uWindowMax; // upper window limit (0-1)
uniform float uStepMultiplier; // step size multiplier (0.25 = high quality, 4 = fast)
uniform bool uIsosurface; // true = isosurface mode, false = volume rendering

// Crop box uniforms
uniform bool uCropEnabled;
uniform vec3 uCropCenter; // center position in [-0.5, 0.5] space
uniform vec3 uCropSize; // half-extents (0.5 = full volume)
uniform mat3 uCropRotation; // rotation matrix

// Cardinal axis slice plane uniforms
uniform bool uSliceEnabled;
uniform int uSliceAxis; // 0 = X, 1 = Y, 2 = Z
uniform float uSlicePosition; // position along axis in [-0.5, 0.5]
uniform bool uSliceFullPlane; // true = ignore crop box, render full plane

varying vec3 vOrigin;
varying vec3 vDirection;

// Hash function for pseudo-random jitter
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Wang hash - integer hash function
uint wangHash(uint seed) {
  seed = (seed ^ 61u) ^ (seed >> 16u);
  seed *= 9u;
  seed = seed ^ (seed >> 4u);
  seed *= 0x27d4eb2du;
  seed = seed ^ (seed >> 15u);
  return seed;
}

// Wang hash averaged over multiple samples for smoother noise
float wangHashAvg(vec2 p) {
  uint px = uint(p.x);
  uint py = uint(p.y);

  float sum = 0.0;
  const int samples = 4;

  for (int i = 0; i < samples; i++) {
    uint seed = px + py * 1973u + uint(i) * 9277u;
    sum += float(wangHash(seed)) / 4294967295.0;
  }

  return sum / float(samples);
}

// Interleaved Gradient Noise by Jorge Jimenez
// Better visual quality, designed for TAA and dithering
float interleavedGradientNoise(vec2 p) {
  vec3 magic = vec3(0.06711056, 0.00583715, 52.9829189);
  return fract(magic.z * fract(dot(p, magic.xy)));
}

// Blue noise approximation - high frequency dominant noise
// Subtracts low frequency to emphasize high frequency components
float blueNoise(vec2 p) {
  float high = hash(p);
  float low = hash(floor(p / 4.0) * 4.0 + 0.5);
  // Subtract low frequency, keep high frequency, remap to 0-1
  float n = high - low * 0.5 + 0.25;
  return clamp(n, 0.0, 1.0);
}

// Hybrid IGN + Hash - uses hash to perturb IGN input coordinates
// This breaks up IGN patterns while keeping full [0,1] range
float hybridNoise(vec2 p) {
  // Use hash to create a small random offset to IGN's input
  float h = hash(p);
  vec2 perturbedP = p + vec2(h * 2.0 - 1.0) * 0.5;
  return interleavedGradientNoise(perturbedP);
}

// Get noise value based on selected type
// 0 = hash, 1 = IGN, 2 = blue, 3 = hybrid, 4 = wang avg
float getNoise(vec2 p) {
  if (uNoiseType == 1) {
    return interleavedGradientNoise(p);
  } else if (uNoiseType == 2) {
    return blueNoise(p);
  } else if (uNoiseType == 3) {
    return hybridNoise(p);
  } else if (uNoiseType == 4) {
    return wangHashAvg(p);
  }
  return hash(p);
}

// Turbo colormap approximation (Google's turbo colormap)
vec3 turbo(float t) {
  const vec4 kRedVec4 = vec4(0.13572138, 4.61539260, -42.66032258, 132.13108234);
  const vec4 kGreenVec4 = vec4(0.09140261, 2.19418839, 4.84296658, -14.18503333);
  const vec4 kBlueVec4 = vec4(0.10667330, 12.64194608, -60.58204836, 110.36276771);
  const vec2 kRedVec2 = vec2(-152.94239396, 59.28637943);
  const vec2 kGreenVec2 = vec2(4.27729857, 2.82956604);
  const vec2 kBlueVec2 = vec2(-89.90310912, 27.34824973);

  t = clamp(t, 0.0, 1.0);
  vec4 v4 = vec4(1.0, t, t * t, t * t * t);
  vec2 v2 = v4.zw * v4.z;
  return vec3(
    dot(v4, kRedVec4) + dot(v2, kRedVec2),
    dot(v4, kGreenVec4) + dot(v2, kGreenVec2),
    dot(v4, kBlueVec4) + dot(v2, kBlueVec2)
  );
}

// Viridis colormap (matplotlib's default, perceptually uniform)
vec3 viridis(float t) {
  const vec3 c0 = vec3(0.267004, 0.004874, 0.329415);
  const vec3 c1 = vec3(0.282327, 0.140926, 0.457517);
  const vec3 c2 = vec3(0.253935, 0.265254, 0.529983);
  const vec3 c3 = vec3(0.206756, 0.371758, 0.553117);
  const vec3 c4 = vec3(0.163625, 0.471133, 0.558148);
  const vec3 c5 = vec3(0.127568, 0.566949, 0.550556);
  const vec3 c6 = vec3(0.134692, 0.658636, 0.517649);
  const vec3 c7 = vec3(0.266941, 0.748751, 0.440573);
  const vec3 c8 = vec3(0.477504, 0.821444, 0.318195);
  const vec3 c9 = vec3(0.741388, 0.873449, 0.149561);
  const vec3 c10 = vec3(0.993248, 0.906157, 0.143936);

  t = clamp(t, 0.0, 1.0);
  float idx = t * 10.0;
  int i = int(floor(idx));
  float f = fract(idx);

  vec3 colors[11];
  colors[0] = c0; colors[1] = c1; colors[2] = c2; colors[3] = c3;
  colors[4] = c4; colors[5] = c5; colors[6] = c6; colors[7] = c7;
  colors[8] = c8; colors[9] = c9; colors[10] = c10;

  if (i >= 10) return c10;
  return mix(colors[i], colors[i + 1], f);
}

// Plasma colormap (matplotlib, perceptually uniform)
vec3 plasma(float t) {
  const vec3 c0 = vec3(0.050383, 0.029803, 0.527975);
  const vec3 c1 = vec3(0.254627, 0.013882, 0.615419);
  const vec3 c2 = vec3(0.417642, 0.000564, 0.658390);
  const vec3 c3 = vec3(0.562738, 0.051545, 0.641509);
  const vec3 c4 = vec3(0.692840, 0.165141, 0.564522);
  const vec3 c5 = vec3(0.798216, 0.280197, 0.469538);
  const vec3 c6 = vec3(0.881443, 0.392529, 0.383229);
  const vec3 c7 = vec3(0.949217, 0.517763, 0.295662);
  const vec3 c8 = vec3(0.988648, 0.652325, 0.211364);
  const vec3 c9 = vec3(0.988648, 0.809579, 0.145357);
  const vec3 c10 = vec3(0.940015, 0.975158, 0.131326);

  t = clamp(t, 0.0, 1.0);
  float idx = t * 10.0;
  int i = int(floor(idx));
  float f = fract(idx);

  vec3 colors[11];
  colors[0] = c0; colors[1] = c1; colors[2] = c2; colors[3] = c3;
  colors[4] = c4; colors[5] = c5; colors[6] = c6; colors[7] = c7;
  colors[8] = c8; colors[9] = c9; colors[10] = c10;

  if (i >= 10) return c10;
  return mix(colors[i], colors[i + 1], f);
}

// Apply colormap based on uniform
// 0 = grayscale, 1 = turbo, 2 = viridis, 3 = plasma
vec3 applyColormap(float t) {
  if (uColormap == 1) {
    return turbo(t);
  } else if (uColormap == 2) {
    return viridis(t);
  } else if (uColormap == 3) {
    return plasma(t);
  }
  return vec3(t); // grayscale
}

// Ray-box intersection for unit cube centered at origin
vec2 intersectBox(vec3 origin, vec3 dir) {
  vec3 boxMin = vec3(-0.5);
  vec3 boxMax = vec3(0.5);
  vec3 invDir = 1.0 / dir;
  vec3 tMin = (boxMin - origin) * invDir;
  vec3 tMax = (boxMax - origin) * invDir;
  vec3 t1 = min(tMin, tMax);
  vec3 t2 = max(tMin, tMax);
  float tNear = max(max(t1.x, t1.y), t1.z);
  float tFar = min(min(t2.x, t2.y), t2.z);
  return vec2(tNear, tFar);
}

// Ray-plane intersection for cardinal axis slice in crop box local space
// Returns t parameter for intersection, or -1 if no hit
float intersectSlicePlane(vec3 origin, vec3 dir) {
  if (!uSliceEnabled) return -1.0;

  // Transform ray to crop box local space (for rotation)
  vec3 localOrigin = uCropRotation * (origin - uCropCenter);
  vec3 localDir = uCropRotation * dir;

  // Get the axis component in local space
  float originAxis = uSliceAxis == 0 ? localOrigin.x : (uSliceAxis == 1 ? localOrigin.y : localOrigin.z);
  float dirAxis = uSliceAxis == 0 ? localDir.x : (uSliceAxis == 1 ? localDir.y : localDir.z);

  // Avoid division by zero (ray parallel to plane)
  if (abs(dirAxis) < 0.0001) return -1.0;

  // Slice position: use crop size for bounded mode, 0.5 (full volume) for full plane mode
  float axisSize = uSliceFullPlane
    ? 0.5
    : (uSliceAxis == 0 ? uCropSize.x : (uSliceAxis == 1 ? uCropSize.y : uCropSize.z));
  float slicePos = uSlicePosition * axisSize;

  float t = (slicePos - originAxis) / dirAxis;
  return t;
}

// Check if point is inside the oriented crop box
bool isInsideCropBox(vec3 p) {
  if (!uCropEnabled) return true;

  // Transform point to crop box local space
  vec3 localP = uCropRotation * (p - uCropCenter);

  // Check against axis-aligned box in local space
  return all(lessThanEqual(abs(localP), uCropSize));
}

// Sample the volume at position p (in [-0.5, 0.5] space)
float sampleVolume(vec3 p) {
  vec3 uvw = p + 0.5; // Convert to [0, 1] for texture sampling
  return texture(uVolume, uvw).r;
}

// Compute gradient (normal) using central differences
vec3 computeGradient(vec3 p) {
  float eps = 0.005; // Small offset for gradient computation
  float dx = sampleVolume(p + vec3(eps, 0.0, 0.0)) - sampleVolume(p - vec3(eps, 0.0, 0.0));
  float dy = sampleVolume(p + vec3(0.0, eps, 0.0)) - sampleVolume(p - vec3(0.0, eps, 0.0));
  float dz = sampleVolume(p + vec3(0.0, 0.0, eps)) - sampleVolume(p - vec3(0.0, 0.0, eps));
  return normalize(vec3(dx, dy, dz));
}

void main() {
  vec3 rayDir = normalize(vDirection);
  vec2 bounds = intersectBox(vOrigin, rayDir);

  if (bounds.x > bounds.y) {
    discard;
  }

  bounds.x = max(bounds.x, 0.0);

  // Slice plane mode - single plane intersection
  if (uSliceEnabled) {
    float tSlice = intersectSlicePlane(vOrigin, rayDir);

    // Check if intersection is valid and within volume bounds
    if (tSlice > 0.0 && tSlice >= bounds.x && tSlice <= bounds.y) {
      vec3 hitPoint = vOrigin + tSlice * rayDir;

      // Check if within volume bounds (should be, but verify)
      if (all(greaterThanEqual(hitPoint, vec3(-0.5))) && all(lessThanEqual(hitPoint, vec3(0.5)))) {
        // Check crop box - discard if outside (unless fullPlane mode)
        if (!uSliceFullPlane && !isInsideCropBox(hitPoint)) {
          discard;
        }

        float density = sampleVolume(hitPoint);

        // Values outside window range are black
        if (density < uWindowMin || density > uWindowMax) {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
          return;
        }

        // Apply windowing - maps [windowMin, windowMax] -> [0, 1]
        float windowedDensity = (density - uWindowMin) / (uWindowMax - uWindowMin);

        // Apply colormap
        vec3 color = applyColormap(windowedDensity);

        gl_FragColor = vec4(color, 1.0);
        return;
      }
    }

    discard;
  }

  float stepSize = uStepMultiplier / uSteps;

  // Align starting position to global slicing planes
  float startDepth = bounds.x;
  float alignedStart = ceil(startDepth / stepSize) * stepSize;

  // Apply jitter for banding correction
  float jitterOffset = getNoise(gl_FragCoord.xy) * stepSize * uJitter;

  vec3 p = vOrigin + (alignedStart + jitterOffset) * rayDir;
  vec3 step = rayDir * stepSize;
  float t = alignedStart + jitterOffset;

  vec4 accumulatedColor = vec4(0.0);

  // Isosurface rendering mode
  if (uIsosurface) {
    float prevDensity = isInsideCropBox(p) ? sampleVolume(p) : 0.0;
    p += step;
    t += stepSize;

    for (float i = 0.0; i < 2500.0; i += 1.0) {
      if (t >= bounds.y) break;

      // Skip samples outside crop box
      if (!isInsideCropBox(p)) {
        prevDensity = 0.0;
        p += step;
        t += stepSize;
        continue;
      }

      float density = sampleVolume(p);

      // Check for crossing the lower threshold (entering the surface)
      bool crossedLower = (prevDensity < uWindowMin && density >= uWindowMin) ||
                          (prevDensity >= uWindowMin && density < uWindowMin);
      // Check for crossing the upper threshold (exiting the surface)
      bool crossedUpper = (prevDensity < uWindowMax && density >= uWindowMax) ||
                          (prevDensity >= uWindowMax && density < uWindowMax);

      if (crossedLower || crossedUpper) {
        // Refine intersection point using binary search
        vec3 pLow = p - step;
        vec3 pHigh = p;
        float threshold = crossedLower ? uWindowMin : uWindowMax;

        for (int j = 0; j < 8; j++) {
          vec3 pMid = (pLow + pHigh) * 0.5;
          float midDensity = sampleVolume(pMid);
          if ((prevDensity < threshold) == (midDensity < threshold)) {
            pLow = pMid;
          } else {
            pHigh = pMid;
          }
        }

        vec3 hitPoint = (pLow + pHigh) * 0.5;

        // Compute gradient for normal (flip for inner surface)
        vec3 normal = computeGradient(hitPoint);
        if (crossedUpper) {
          normal = -normal; // Flip normal for upper threshold (inner surface)
        }

        // Camera-relative lighting (light offset slightly from camera)
        vec3 viewDir = -rayDir;
        vec3 cameraRight = normalize(cross(viewDir, vec3(0.0, 1.0, 0.0)));
        vec3 cameraUp = normalize(cross(cameraRight, viewDir));
        // Position light slightly above and to the right of camera
        vec3 lightPos = vOrigin + cameraRight * 0.3 + cameraUp * 0.5;
        vec3 lightDir = normalize(lightPos - hitPoint);

        // Diffuse - use absolute value to light both sides
        float diff = abs(dot(normal, lightDir));

        // Specular (Blinn-Phong)
        vec3 halfDir = normalize(lightDir + viewDir);
        float spec = pow(max(abs(dot(normal, halfDir)), 0.0), 32.0);

        // Ambient + diffuse + specular
        float ambient = 0.3;
        float lighting = ambient + diff * 0.5 + spec * 0.2;

        // Color based on which threshold was crossed
        vec3 baseColor = crossedLower ? vec3(0.8, 0.3, 0.2) : vec3(0.2, 0.5, 0.8);
        vec3 color = baseColor * lighting;

        gl_FragColor = vec4(color, 1.0);
        return;
      }

      prevDensity = density;
      p += step;
      t += stepSize;
    }

    // No surface hit
    discard;
  }

  // Volume rendering mode
  for (float i = 0.0; i < 2500.0; i += 1.0) {
    if (t >= bounds.y) break;

    // Skip samples outside crop box
    if (!isInsideCropBox(p)) {
      p += step;
      t += stepSize;
      continue;
    }

    float density = sampleVolume(p);

    // Values below windowMin or above windowMax become transparent
    if (density < uWindowMin || density > uWindowMax) {
      p += step;
      t += stepSize;
      continue;
    }

    // Apply window mapping - maps [windowMin, windowMax] -> [0, 1]
    float windowedDensity = (density - uWindowMin) / (uWindowMax - uWindowMin);

    // uOpacity is the per-voxel opacity multiplier (0 = transparent, 1 = fully opaque)
    // Beer-Lambert step size correction for accumulated opacity
    float alpha = 1.0 - pow(1.0 - uOpacity, uStepMultiplier);

    vec3 color = applyColormap(windowedDensity);

    // Front-to-back compositing
    accumulatedColor.rgb += (1.0 - accumulatedColor.a) * alpha * color;
    accumulatedColor.a += (1.0 - accumulatedColor.a) * alpha;

    // Early ray termination
    if (accumulatedColor.a >= 0.97) break;

    p += step;
    t += stepSize;
  }

  gl_FragColor = accumulatedColor;
}
`;
