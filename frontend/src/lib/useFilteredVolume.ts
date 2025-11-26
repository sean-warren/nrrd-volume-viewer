import { useEffect, useState, useRef } from "react";
import * as THREE from "three";
import type { VolumeData } from "./nrrdLoader";

// LRU Cache for filtered volumes
class LRUCache<K, V> {
  private cache = new Map<K, V>();
  private maxSize: number;

  constructor(maxSize: number) {
    this.maxSize = maxSize;
  }

  get(key: K): V | undefined {
    const value = this.cache.get(key);
    if (value !== undefined) {
      // Move to end (most recently used)
      this.cache.delete(key);
      this.cache.set(key, value);
    }
    return value;
  }

  set(key: K, value: V): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      // Evict oldest (first item)
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) {
        this.cache.delete(oldest);
      }
    }
    this.cache.set(key, value);
  }

  has(key: K): boolean {
    return this.cache.has(key);
  }

  clear(): void {
    this.cache.clear();
  }
}

// Cache filtered volume data (key: "volumeId-radius", value: Uint8Array)
// Keep max 4 entries (~400MB for 100M voxel volumes)
// Cache all 6 radius options (0, 0.5, 1, 2, 4, 8) per volume
const volumeCache = new LRUCache<string, Uint8Array>(6);
let volumeIdCounter = 0;
const volumeIdMap = new WeakMap<VolumeData, number>();

function getVolumeId(volumeData: VolumeData): number {
  let id = volumeIdMap.get(volumeData);
  if (id === undefined) {
    id = volumeIdCounter++;
    volumeIdMap.set(volumeData, id);
  }
  return id;
}

// Pool of workers for parallel processing
const NUM_WORKERS = navigator.hardwareConcurrency || 4;
let workerPool: Worker[] | null = null;
let requestIdCounter = 0;

function getWorkerPool(): Worker[] {
  if (!workerPool) {
    workerPool = [];
    for (let i = 0; i < NUM_WORKERS; i++) {
      workerPool.push(
        new Worker(new URL("./wasmGaussianWorker.ts", import.meta.url), {
          type: "module",
        })
      );
    }
  }
  return workerPool;
}

// Process volume in parallel chunks
async function parallelGaussianBlur(
  data: Uint8Array,
  width: number,
  height: number,
  depth: number,
  sigma: number
): Promise<Uint8Array> {
  const workers = getWorkerPool();

  // For separable Gaussian, we need to do 3 full passes (X, Y, Z)
  // Each pass needs the full previous result, so we can't easily parallelize across passes
  // Instead, we'll just use a single worker for now but keep the pool ready for future use

  // Use single worker for full blur (separable filter needs full data for each pass)
  return new Promise<Uint8Array>((resolve, reject) => {
    const worker = workers[0];
    const requestId = ++requestIdCounter;

    const handleMessage = (e: MessageEvent) => {
      // Only handle messages for this specific request
      if (e.data.id !== requestId) return;

      worker.removeEventListener("message", handleMessage);
      if (e.data.error) {
        reject(new Error(e.data.error));
      } else {
        resolve(new Uint8Array(e.data.buffer));
      }
    };

    worker.addEventListener("message", handleMessage);

    const buffer = data.buffer.slice(0);
    worker.postMessage(
      { id: requestId, data: buffer, width, height, depth, sigma },
      { transfer: [buffer] }
    );
  });
}

interface FilteredVolumeResult {
  texture: THREE.Data3DTexture | null;
  loading: boolean;
}

export function useFilteredVolume(
  volumeData: VolumeData | null,
  radius: number,
  filter: "nearest" | "trilinear"
): FilteredVolumeResult {
  const [texture, setTexture] = useState<THREE.Data3DTexture | null>(null);
  const [loading, setLoading] = useState(false);
  const prevTextureRef = useRef<THREE.Data3DTexture | null>(null);

  useEffect(() => {
    // Skip processing if no volume data provided
    if (!volumeData) {
      return;
    }

    // Capture for use in async function
    const currentVolumeData = volumeData;

    let cancelled = false;

    // Convert radius to sigma (kernel radius = ceil(3*sigma), so sigma ≈ radius/3)
    const sigma = radius > 0 ? radius / 3 : 0;
    const volumeId = getVolumeId(currentVolumeData);
    const cacheKey = `${volumeId}-${radius}`;

    async function processVolume() {
      const { data, width, height, depth } = currentVolumeData;

      // Capture the radius this effect was started with for logging
      const effectRadius = radius;

      // Check cache first
      const cachedData = volumeCache.get(cacheKey);
      let normalizedData: Uint8Array;

      if (cachedData) {
        console.log(`Cache hit for radius=${effectRadius}, key=${cacheKey}`);
        normalizedData = cachedData;
      } else {
        // For radius=0, we just need to normalize (no worker needed)
        // For radius>0, we normalize then blur via worker

        // Normalize data to 0-255 uint8 range
        let min = Infinity;
        let max = -Infinity;
        for (let i = 0; i < data.length; i++) {
          if (data[i] < min) min = data[i];
          if (data[i] > max) max = data[i];
        }

        normalizedData = new Uint8Array(width * height * depth);
        const range = max - min || 1;
        for (let i = 0; i < data.length; i++) {
          normalizedData[i] = ((data[i] - min) / range) * 255;
        }

        // Apply Gaussian filter if radius > 0 using WASM in worker
        if (radius > 0) {
          setLoading(true);
          const startTime = performance.now();

          try {
            console.log(`Starting blur for radius=${effectRadius}, key=${cacheKey}`);
            normalizedData = await parallelGaussianBlur(
              normalizedData,
              width,
              height,
              depth,
              sigma
            );
            console.log(
              `WASM+Worker Gaussian blur took ${(performance.now() - startTime).toFixed(1)}ms for radius=${effectRadius}`
            );
          } catch (e) {
            console.error("Gaussian filter failed:", e);
          }

          if (cancelled) {
            console.log(`Cancelled after blur for radius=${effectRadius}, not caching`);
            setLoading(false);
            return;
          }
          setLoading(false);
        } else {
          console.log(`Radius=0, skipping blur`);
        }

        // Don't cache if cancelled (radius changed while processing)
        if (cancelled) {
          console.log(`Cancelled before cache for radius=${effectRadius}, not caching`);
          return;
        }

        // Store in cache
        console.log(`Caching radius=${effectRadius}, key=${cacheKey}`);
        volumeCache.set(cacheKey, normalizedData);
      }

      // Dispose previous texture
      if (prevTextureRef.current) {
        prevTextureRef.current.dispose();
      }

      // Create texture
      const tex = new THREE.Data3DTexture(normalizedData, width, height, depth);
      tex.format = THREE.RedFormat;
      tex.type = THREE.UnsignedByteType;
      const filterMode =
        filter === "nearest" ? THREE.NearestFilter : THREE.LinearFilter;
      tex.minFilter = filterMode;
      tex.magFilter = filterMode;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.wrapR = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;

      if (!cancelled) {
        console.log(`Setting new texture for radius=${radius}`);
        prevTextureRef.current = tex;
        setTexture(tex);
      }
    }

    processVolume();

    return () => {
      cancelled = true;
    };
  }, [volumeData, radius, filter]);

  return { texture, loading };
}
