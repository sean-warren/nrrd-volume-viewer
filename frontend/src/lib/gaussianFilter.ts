// Utility to run Gaussian filter in a web worker

let worker: Worker | null = null;

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(
      new URL("./gaussianWorker.ts", import.meta.url),
      { type: "module" }
    );
  }
  return worker;
}

export function gaussianFilter3D(
  data: Uint8Array,
  width: number,
  height: number,
  depth: number,
  sigma: number
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const w = getWorker();

    const handleMessage = (e: MessageEvent<ArrayBuffer>) => {
      w.removeEventListener("message", handleMessage);
      w.removeEventListener("error", handleError);
      resolve(new Uint8Array(e.data));
    };

    const handleError = (e: ErrorEvent) => {
      w.removeEventListener("message", handleMessage);
      w.removeEventListener("error", handleError);
      reject(new Error(e.message));
    };

    w.addEventListener("message", handleMessage);
    w.addEventListener("error", handleError);

    // Copy the data to transfer
    const buffer = data.buffer.slice(0);

    w.postMessage(
      { data: buffer, width, height, depth, sigma },
      [buffer]
    );
  });
}

export function terminateWorker(): void {
  if (worker) {
    worker.terminate();
    worker = null;
  }
}
