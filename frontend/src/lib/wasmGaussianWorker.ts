// Web Worker that uses WASM for 3D Gaussian filtering

interface GaussianMessage {
  id: number;
  data: ArrayBuffer;
  width: number;
  height: number;
  depth: number;
  sigma: number;
}

let wasmModule: typeof import("../wasm/hello_wasm") | null = null;

async function initWasm() {
  if (!wasmModule) {
    const wasm = await import("../wasm/hello_wasm");
    await wasm.default();
    wasmModule = wasm;
  }
  return wasmModule;
}

self.onmessage = async (e: MessageEvent<GaussianMessage>) => {
  const { id, data, width, height, depth, sigma } = e.data;
  const input = new Uint8Array(data);

  try {
    const wasm = await initWasm();
    const result = wasm.gaussian_blur_3d(input, width, height, depth, sigma);

    // Transfer the buffer back with request ID
    self.postMessage({ id, buffer: result.buffer }, { transfer: [result.buffer] });
  } catch (error) {
    self.postMessage({ id, error: String(error) });
  }
};
