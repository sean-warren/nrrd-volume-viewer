import { logDebug, logWarn } from "lib/logger";
import pako from "pako";
import type { VolumeData, VolumeParser } from "types";

interface NRRDHeader {
  type: string;
  dimension: number;
  sizes: number[];
  spacings: number[];
  encoding: string;
  endian: "little" | "big";
}

export class NRRDParser implements VolumeParser {
  readonly extensions = ["nrrd"] as const;

  async parse(buffer: ArrayBuffer): Promise<VolumeData> {
    const bytes = new Uint8Array(buffer);

    // Find header/data separator (blank line)
    const headerEnd = this.findHeaderEnd(bytes);
    if (headerEnd === -1) {
      throw new Error("Could not find NRRD header/data separator");
    }

    // Parse header
    const headerBytes = bytes.slice(0, headerEnd);
    const headerText = new TextDecoder().decode(headerBytes);
    const header = this.parseHeader(headerText);

    // Extract and decompress data
    let dataBytes = bytes.slice(headerEnd);
    if (header.encoding === "gzip" || header.encoding === "gz") {
      dataBytes = pako.inflate(dataBytes);
    } else if (header.encoding !== "raw") {
      throw new Error(`Unsupported NRRD encoding: ${header.encoding}`);
    }

    // Normalize to Uint8Array
    const voxels = this.normalizeToUint8(
      dataBytes.buffer.slice(
        dataBytes.byteOffset,
        dataBytes.byteOffset + dataBytes.byteLength
      ),
      header.type,
      header.endian
    );

    // Validate data size
    const expectedSize = header.sizes.reduce((a, b) => a * b, 1);
    if (voxels.length !== expectedSize) {
      logWarn(
        `Data size mismatch: expected ${expectedSize}, got ${voxels.length}`
      );
    }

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

  private findHeaderEnd(bytes: Uint8Array): number {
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

  private parseHeader(headerText: string): NRRDHeader {
    const lines = headerText.split("\n");
    const header: Partial<NRRDHeader> = {
      endian: "little",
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
        case "endian":
          header.endian = value.toLowerCase() as "little" | "big";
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

  private getBytesPerElement(type: string): number {
    switch (type) {
      case "uint8":
      case "int8":
      case "uchar":
      case "signed char":
      case "unsigned char":
        return 1;
      case "uint16":
      case "int16":
      case "short":
      case "unsigned short":
      case "ushort":
        return 2;
      case "uint32":
      case "int32":
      case "int":
      case "unsigned int":
        return 4;
      case "float":
      case "float32":
        return 4;
      case "double":
      case "float64":
        return 8;
      default:
        throw new Error(`Unsupported NRRD type: ${type}`);
    }
  }

  private normalizeToUint8(
    buffer: ArrayBuffer,
    type: string,
    endian: "little" | "big"
  ): Uint8Array {
    // Fast path: uint8 data can be used directly
    if (type === "uint8" || type === "uchar" || type === "unsigned char") {
      return new Uint8Array(buffer);
    }

    const isLittleEndian = endian === "little";
    const dataView = new DataView(buffer);
    const bytesPerElement = this.getBytesPerElement(type);
    const numElements = buffer.byteLength / bytesPerElement;
    const result = new Uint8Array(numElements);

    // First pass: find min/max
    let min = Infinity;
    let max = -Infinity;

    for (let i = 0; i < numElements; i++) {
      const value = this.readValue(
        dataView,
        i * bytesPerElement,
        type,
        isLittleEndian
      );
      if (value < min) min = value;
      if (value > max) max = value;
    }

    // Second pass: normalize to 0-255
    const range = max - min;
    if (range === 0) {
      result.fill(0);
    } else {
      const scale = 255 / range;
      for (let i = 0; i < numElements; i++) {
        const value = this.readValue(
          dataView,
          i * bytesPerElement,
          type,
          isLittleEndian
        );
        result[i] = Math.round((value - min) * scale);
      }
    }

    logDebug(`NRRD data range: [${min}, ${max}], normalized to [0, 255]`);

    return result;
  }

  private readValue(
    dataView: DataView,
    offset: number,
    type: string,
    isLittleEndian: boolean
  ): number {
    switch (type) {
      case "uint8":
      case "uchar":
      case "unsigned char":
        return dataView.getUint8(offset);
      case "int8":
      case "signed char":
        return dataView.getInt8(offset);
      case "uint16":
      case "unsigned short":
      case "ushort":
        return dataView.getUint16(offset, isLittleEndian);
      case "int16":
      case "short":
        return dataView.getInt16(offset, isLittleEndian);
      case "uint32":
      case "unsigned int":
        return dataView.getUint32(offset, isLittleEndian);
      case "int32":
      case "int":
        return dataView.getInt32(offset, isLittleEndian);
      case "float":
      case "float32":
        return dataView.getFloat32(offset, isLittleEndian);
      case "double":
      case "float64":
        return dataView.getFloat64(offset, isLittleEndian);
      default:
        throw new Error(`Unsupported NRRD type: ${type}`);
    }
  }
}
