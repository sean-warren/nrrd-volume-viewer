import pako from "pako";

interface NRRDHeader {
  type: string;
  dimension: number;
  sizes: number[];
  spacings: number[];
  encoding: string;
}

interface ParseResult {
  voxels: Uint8Array;
  shape: [number, number, number];
  voxelSize: number;
}

function findHeaderEnd(bytes: Uint8Array): number {
  for (let i = 0; i < bytes.length - 1; i++) {
    // Look for \n\n
    if (bytes[i] === 10 && bytes[i + 1] === 10) {
      return i + 2;
    }
    // Look for \r\n\r\n
    if (
      bytes[i] === 13 &&
      bytes[i + 1] === 10 &&
      bytes[i + 2] === 13 &&
      bytes[i + 3] === 10
    ) {
      return i + 4;
    }
  }
  return -1;
}

function parseHeader(headerText: string): NRRDHeader {
  const lines = headerText.split("\n");
  const header: Partial<NRRDHeader> = {
    spacings: [1, 1, 1],
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const colonIndex = trimmed.indexOf(":");
    if (colonIndex === -1) continue;

    const key = trimmed.slice(0, colonIndex).trim().toLowerCase();
    const value = trimmed.slice(colonIndex + 1).trim();

    switch (key) {
      case "type":
        header.type = value;
        break;
      case "dimension":
        header.dimension = parseInt(value, 10);
        break;
      case "sizes":
        header.sizes = value.split(/\s+/).map(Number);
        break;
      case "spacings":
      case "space directions": {
        if (value.includes("(")) {
          // Parse space directions format: (1,0,0) (0,1,0) (0,0,1)
          const matches = value.match(/\(([^)]+)\)/g);
          if (matches) {
            header.spacings = matches.map((m) => {
              const nums = m.slice(1, -1).split(",").map(Number);
              return Math.sqrt(nums.reduce((sum, n) => sum + n * n, 0));
            });
          }
        } else {
          header.spacings = value.split(/\s+/).map(Number);
        }
        break;
      }
      case "encoding":
        header.encoding = value.toLowerCase();
        break;
    }
  }

  // Validate required fields
  if (!header.type) throw new Error("NRRD missing type field");
  if (!header.dimension) throw new Error("NRRD missing dimension field");
  if (!header.sizes) throw new Error("NRRD missing sizes field");
  if (!header.encoding) throw new Error("NRRD missing encoding field");

  // Ensure spacings array matches dimensions
  while (header.spacings!.length < header.dimension) {
    header.spacings!.push(1);
  }

  return header as NRRDHeader;
}

function normalizeToUint8(buffer: ArrayBuffer, type: string): Uint8Array {
  // Fast path: uint8 data can be used directly
  if (type === "uint8" || type === "uchar" || type === "unsigned char") {
    return new Uint8Array(buffer);
  }

  throw new Error(`Unsupported NRRD type for normalization: ${type}`);
}

function parseNRRD(buffer: ArrayBuffer): ParseResult {
  const bytes = new Uint8Array(buffer);

  // Find header/data separator (blank line)
  const headerEnd = findHeaderEnd(bytes);
  if (headerEnd === -1) {
    throw new Error("Could not find NRRD header/data separator");
  }

  // Parse header
  const headerBytes = bytes.slice(0, headerEnd);
  const headerText = new TextDecoder().decode(headerBytes);
  const header = parseHeader(headerText);

  // Extract and decompress data
  let dataBytes = bytes.slice(headerEnd);
  if (header.encoding === "gzip" || header.encoding === "gz") {
    dataBytes = pako.inflate(dataBytes);
  } else if (header.encoding !== "raw") {
    throw new Error(`Unsupported NRRD encoding: ${header.encoding}`);
  }

  // Normalize to Uint8Array
  const voxels = normalizeToUint8(
    dataBytes.buffer.slice(
      dataBytes.byteOffset,
      dataBytes.byteOffset + dataBytes.byteLength
    ),
    header.type
  );

  const shape: [number, number, number] = [
    header.sizes[0] ?? 1,
    header.sizes[1] ?? 1,
    header.sizes[2] ?? 1,
  ];

  // Use average spacing as uniform voxel size
  const spacings = header.spacings;
  const voxelSize = (spacings[0] + spacings[1] + spacings[2]) / 3;

  return { voxels, shape, voxelSize };
}

// Worker message handler
onmessage = (e: MessageEvent<ArrayBuffer>) => {
  try {
    const startTime = performance.now();
    const result = parseNRRD(e.data);
    const parseTimeMs = performance.now() - startTime;
    // Transfer the voxels buffer back to main thread
    postMessage({ ...result, parseTimeMs }, { transfer: [result.voxels.buffer] });
  } catch (error) {
    postMessage({ error: (error as Error).message });
  }
};
