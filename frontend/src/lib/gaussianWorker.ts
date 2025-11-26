// Web Worker for 3D Gaussian filtering

interface GaussianMessage {
  data: ArrayBuffer;
  width: number;
  height: number;
  depth: number;
  sigma: number;
}

// Generate 1D Gaussian kernel
function generateGaussianKernel(sigma: number): Float32Array {
  const radius = Math.ceil(sigma * 3);
  const size = radius * 2 + 1;
  const kernel = new Float32Array(size);
  const sigma2 = sigma * sigma;
  let sum = 0;

  for (let i = 0; i < size; i++) {
    const x = i - radius;
    kernel[i] = Math.exp(-(x * x) / (2 * sigma2));
    sum += kernel[i];
  }

  // Normalize
  for (let i = 0; i < size; i++) {
    kernel[i] /= sum;
  }

  return kernel;
}

// Separable 3D Gaussian blur - apply 1D blur in each dimension
function gaussianBlur3D(
  input: Uint8Array,
  width: number,
  height: number,
  depth: number,
  sigma: number
): Uint8Array {
  const kernel = generateGaussianKernel(sigma);
  const radius = Math.floor(kernel.length / 2);

  // Temporary buffers for separable filter
  const temp1 = new Float32Array(width * height * depth);
  const temp2 = new Float32Array(width * height * depth);
  const output = new Uint8Array(width * height * depth);

  // Pass 1: Blur along X
  for (let z = 0; z < depth; z++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          const sx = Math.max(0, Math.min(width - 1, x + k));
          const idx = sx + y * width + z * width * height;
          sum += input[idx] * kernel[k + radius];
        }
        temp1[x + y * width + z * width * height] = sum;
      }
    }
  }

  // Pass 2: Blur along Y
  for (let z = 0; z < depth; z++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          const sy = Math.max(0, Math.min(height - 1, y + k));
          const idx = x + sy * width + z * width * height;
          sum += temp1[idx] * kernel[k + radius];
        }
        temp2[x + y * width + z * width * height] = sum;
      }
    }
  }

  // Pass 3: Blur along Z
  for (let z = 0; z < depth; z++) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          const sz = Math.max(0, Math.min(depth - 1, z + k));
          const idx = x + y * width + sz * width * height;
          sum += temp2[idx] * kernel[k + radius];
        }
        output[x + y * width + z * width * height] = Math.round(
          Math.max(0, Math.min(255, sum))
        );
      }
    }
  }

  return output;
}

self.onmessage = (e: MessageEvent<GaussianMessage>) => {
  const { data, width, height, depth, sigma } = e.data;
  const input = new Uint8Array(data);

  const result = gaussianBlur3D(input, width, height, depth, sigma);

  // Transfer the buffer back
  self.postMessage(result.buffer, { transfer: [result.buffer] });
};
