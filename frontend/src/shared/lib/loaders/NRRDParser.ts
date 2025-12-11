import { logDebug } from "shared/lib/logger";
import type { VolumeData, VolumeParser } from "shared/types";
import NRRDWorker from "./nrrd.worker?worker";

interface WorkerResult {
  voxels: Uint8Array;
  shape: [number, number, number];
  voxelSize: number;
  parseTimeMs: number;
}

interface WorkerError {
  error: string;
}

type WorkerResponse = WorkerResult | WorkerError;

function isWorkerError(response: WorkerResponse): response is WorkerError {
  return "error" in response;
}

export class NRRDParser implements VolumeParser {
  readonly extensions = ["nrrd"] as const;

  async parse(buffer: ArrayBuffer): Promise<VolumeData> {
    return new Promise((resolve, reject) => {
      const worker = new NRRDWorker();

      worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        worker.terminate();

        if (isWorkerError(e.data)) {
          reject(new Error(e.data.error));
        } else {
          logDebug(
            `NRRD parsing completed in ${e.data.parseTimeMs.toFixed(1)}ms`
          );
          resolve({
            voxels: e.data.voxels,
            shape: e.data.shape,
            voxelSize: e.data.voxelSize,
          });
        }
      };

      worker.onerror = (e) => {
        worker.terminate();
        reject(new Error(`Worker error: ${e.message}`));
      };

      // Transfer the buffer to the worker
      worker.postMessage(buffer, [buffer]);
    });
  }
}
