import pako from "pako";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NRRDParser } from "./NRRDParser";

function createNRRDContent(options: {
  type?: string;
  dimension?: number;
  sizes?: number[];
  spacings?: number[];
  encoding?: string;
  endian?: string;
  data: ArrayBuffer;
}): ArrayBuffer {
  const {
    type = "uint8",
    dimension = 3,
    sizes = [4, 4, 4],
    spacings = [1, 1, 1],
    encoding = "raw",
    endian = "little",
    data,
  } = options;

  const header = [
    "NRRD0004",
    `type: ${type}`,
    `dimension: ${dimension}`,
    `sizes: ${sizes.join(" ")}`,
    `spacings: ${spacings.join(" ")}`,
    `encoding: ${encoding}`,
    `endian: ${endian}`,
    "",
    "",
  ].join("\n");

  const headerBytes = new TextEncoder().encode(header);
  const dataBytes = new Uint8Array(data);

  const combined = new Uint8Array(headerBytes.length + dataBytes.length);
  combined.set(headerBytes, 0);
  combined.set(dataBytes, headerBytes.length);

  return combined.buffer;
}

describe("NRRDParser", () => {
  let parser: NRRDParser;

  beforeEach(() => {
    parser = new NRRDParser();
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  describe("extensions", () => {
    it("should handle nrrd extension", () => {
      expect(parser.extensions).toContain("nrrd");
    });
  });

  describe("header parsing", () => {
    it("should parse uint8 NRRD files", async () => {
      const data = new Uint8Array([0, 128, 255, 64]).buffer;
      const nrrdContent = createNRRDContent({
        type: "uint8",
        sizes: [2, 2, 1],
        data,
      });

      const result = await parser.parse(nrrdContent);

      expect(result.shape).toEqual([2, 2, 1]);
      expect(result.voxelSize).toBe(1);
      expect(result.voxels).toBeInstanceOf(Uint8Array);
      expect(result.voxels.length).toBe(4);
    });

    it("should parse dimensions correctly", async () => {
      const data = new Uint8Array(10 * 20 * 30).buffer;
      const nrrdContent = createNRRDContent({
        sizes: [10, 20, 30],
        data,
      });

      const result = await parser.parse(nrrdContent);

      expect(result.shape).toEqual([10, 20, 30]);
    });

    it("should compute average voxelSize from spacings", async () => {
      const data = new Uint8Array(4).buffer;
      const nrrdContent = createNRRDContent({
        sizes: [2, 2, 1],
        spacings: [0.5, 0.5, 1.0],
        data,
      });

      const result = await parser.parse(nrrdContent);

      // Average of [0.5, 0.5, 1.0] = 2/3
      expect(result.voxelSize).toBeCloseTo(2 / 3, 5);
    });
  });

  describe("data type handling", () => {
    it("should normalize uint8 data to [0, 255]", async () => {
      const data = new Uint8Array([0, 128, 255]).buffer;
      const nrrdContent = createNRRDContent({
        type: "uint8",
        sizes: [3, 1, 1],
        data,
      });

      const result = await parser.parse(nrrdContent);

      // uint8 data is passed through directly
      expect(result.voxels[0]).toBe(0);
      expect(result.voxels[1]).toBe(128);
      expect(result.voxels[2]).toBe(255);
    });

    it("should normalize uint16 data to [0, 255]", async () => {
      const rawData = new Uint16Array([0, 32768, 65535]);
      const data = rawData.buffer;
      const nrrdContent = createNRRDContent({
        type: "uint16",
        sizes: [3, 1, 1],
        endian: "little",
        data,
      });

      const result = await parser.parse(nrrdContent);

      expect(result.voxels[0]).toBe(0);
      expect(result.voxels[1]).toBeCloseTo(128, 0);
      expect(result.voxels[2]).toBe(255);
    });

    it("should normalize int16 data to [0, 255]", async () => {
      const rawData = new Int16Array([-32768, 0, 32767]);
      const data = rawData.buffer;
      const nrrdContent = createNRRDContent({
        type: "int16",
        sizes: [3, 1, 1],
        endian: "little",
        data,
      });

      const result = await parser.parse(nrrdContent);

      expect(result.voxels[0]).toBe(0);
      expect(result.voxels[1]).toBeCloseTo(128, 0);
      expect(result.voxels[2]).toBe(255);
    });

    it("should normalize float32 data to [0, 255]", async () => {
      const rawData = new Float32Array([0.0, 0.5, 1.0]);
      const data = rawData.buffer;
      const nrrdContent = createNRRDContent({
        type: "float32",
        sizes: [3, 1, 1],
        endian: "little",
        data,
      });

      const result = await parser.parse(nrrdContent);

      expect(result.voxels[0]).toBe(0);
      expect(result.voxels[1]).toBeCloseTo(128, 0);
      expect(result.voxels[2]).toBe(255);
    });
  });

  describe("gzip encoding", () => {
    it("should decompress gzip encoded data", async () => {
      const rawData = new Uint8Array([0, 128, 255, 64]);
      const compressedData = pako.gzip(rawData);

      const header = [
        "NRRD0004",
        "type: uint8",
        "dimension: 3",
        "sizes: 2 2 1",
        "spacings: 1 1 1",
        "encoding: gzip",
        "endian: little",
        "",
        "",
      ].join("\n");

      const headerBytes = new TextEncoder().encode(header);
      const combined = new Uint8Array(
        headerBytes.length + compressedData.length
      );
      combined.set(headerBytes, 0);
      combined.set(compressedData, headerBytes.length);

      const result = await parser.parse(combined.buffer);

      expect(result.voxels.length).toBe(4);
      expect(result.voxels[0]).toBe(0);
      expect(result.voxels[2]).toBe(255);
    });

    it("should handle gz encoding alias", async () => {
      const rawData = new Uint8Array([0, 128, 255, 64]);
      const compressedData = pako.gzip(rawData);

      const header = [
        "NRRD0004",
        "type: uint8",
        "dimension: 3",
        "sizes: 2 2 1",
        "spacings: 1 1 1",
        "encoding: gz",
        "endian: little",
        "",
        "",
      ].join("\n");

      const headerBytes = new TextEncoder().encode(header);
      const combined = new Uint8Array(
        headerBytes.length + compressedData.length
      );
      combined.set(headerBytes, 0);
      combined.set(compressedData, headerBytes.length);

      const result = await parser.parse(combined.buffer);

      expect(result.voxels.length).toBe(4);
    });
  });

  describe("error handling", () => {
    it("should throw if header/data separator not found", async () => {
      const invalidContent = new TextEncoder().encode(
        "NRRD0004\ntype: uint8\nno blank line"
      ).buffer;

      await expect(parser.parse(invalidContent)).rejects.toThrow(
        "Could not find NRRD header/data separator"
      );
    });

    it("should throw for unsupported encoding", async () => {
      const data = new Uint8Array(4).buffer;
      const nrrdContent = createNRRDContent({
        sizes: [2, 2, 1],
        encoding: "bzip2",
        data,
      });

      await expect(parser.parse(nrrdContent)).rejects.toThrow(
        "Unsupported NRRD encoding"
      );
    });

    it("should throw if type field is missing", async () => {
      const header = [
        "NRRD0004",
        "dimension: 3",
        "sizes: 2 2 2",
        "encoding: raw",
        "",
        "",
      ].join("\n");

      const headerBytes = new TextEncoder().encode(header);
      const dataBytes = new Uint8Array(8);
      const combined = new Uint8Array(headerBytes.length + dataBytes.length);
      combined.set(headerBytes, 0);
      combined.set(dataBytes, headerBytes.length);

      await expect(parser.parse(combined.buffer)).rejects.toThrow(
        "NRRD missing type field"
      );
    });

    it("should throw for unsupported type", async () => {
      const data = new Uint8Array(8).buffer;
      const nrrdContent = createNRRDContent({
        type: "complex64",
        sizes: [2, 2, 2],
        data,
      });

      await expect(parser.parse(nrrdContent)).rejects.toThrow(
        "Unsupported NRRD type"
      );
    });
  });

  describe("header field validation", () => {
    it("should use default spacing of 1 if not specified", async () => {
      const header = [
        "NRRD0004",
        "type: uint8",
        "dimension: 3",
        "sizes: 2 2 2",
        "encoding: raw",
        "",
        "",
      ].join("\n");

      const headerBytes = new TextEncoder().encode(header);
      const dataBytes = new Uint8Array(8);
      const combined = new Uint8Array(headerBytes.length + dataBytes.length);
      combined.set(headerBytes, 0);
      combined.set(dataBytes, headerBytes.length);

      const result = await parser.parse(combined.buffer);

      expect(result.voxelSize).toBe(1);
    });

    it("should ignore comment lines in header", async () => {
      const header = [
        "NRRD0004",
        "# This is a comment",
        "type: uint8",
        "# Another comment",
        "dimension: 3",
        "sizes: 2 2 2",
        "encoding: raw",
        "",
        "",
      ].join("\n");

      const headerBytes = new TextEncoder().encode(header);
      const dataBytes = new Uint8Array(8);
      const combined = new Uint8Array(headerBytes.length + dataBytes.length);
      combined.set(headerBytes, 0);
      combined.set(dataBytes, headerBytes.length);

      const result = await parser.parse(combined.buffer);

      expect(result.shape).toEqual([2, 2, 2]);
    });

    it("should parse space directions format", async () => {
      const header = [
        "NRRD0004",
        "type: uint8",
        "dimension: 3",
        "sizes: 2 2 2",
        "space directions: (2,0,0) (0,3,0) (0,0,4)",
        "encoding: raw",
        "",
        "",
      ].join("\n");

      const headerBytes = new TextEncoder().encode(header);
      const dataBytes = new Uint8Array(8);
      const combined = new Uint8Array(headerBytes.length + dataBytes.length);
      combined.set(headerBytes, 0);
      combined.set(dataBytes, headerBytes.length);

      const result = await parser.parse(combined.buffer);

      // Average of [2, 3, 4] = 3
      expect(result.voxelSize).toBe(3);
    });

    it("should handle Windows-style line endings (CRLF)", async () => {
      const header = [
        "NRRD0004",
        "type: uint8",
        "dimension: 3",
        "sizes: 2 2 2",
        "encoding: raw",
        "",
        "",
      ].join("\r\n");

      const headerBytes = new TextEncoder().encode(header);
      const dataBytes = new Uint8Array(8);
      const combined = new Uint8Array(headerBytes.length + dataBytes.length);
      combined.set(headerBytes, 0);
      combined.set(dataBytes, headerBytes.length);

      const result = await parser.parse(combined.buffer);

      expect(result.shape).toEqual([2, 2, 2]);
    });
  });

  describe("data normalization edge cases", () => {
    it("should handle constant data (all same value)", async () => {
      const data = new Uint8Array([100, 100, 100, 100]).buffer;
      const nrrdContent = createNRRDContent({
        sizes: [2, 2, 1],
        data,
      });

      const result = await parser.parse(nrrdContent);

      // All uint8 values are passed through directly
      expect(result.voxels.every((v) => v === 100)).toBe(true);
    });

    it("should warn on data size mismatch", async () => {
      const warnSpy = vi.spyOn(console, "warn");

      // Create data that doesn't match expected size
      const data = new Uint8Array(10).buffer;
      const nrrdContent = createNRRDContent({
        sizes: [2, 2, 2],
        data,
      });

      await parser.parse(nrrdContent);

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining("Data size mismatch")
      );
    });
  });

  describe("endianness", () => {
    it("should handle big endian uint16 data", async () => {
      const buffer = new ArrayBuffer(6);
      const view = new DataView(buffer);
      view.setUint16(0, 0, false);
      view.setUint16(2, 32768, false);
      view.setUint16(4, 65535, false);

      const nrrdContent = createNRRDContent({
        type: "uint16",
        sizes: [3, 1, 1],
        endian: "big",
        data: buffer,
      });

      const result = await parser.parse(nrrdContent);

      expect(result.voxels[0]).toBe(0);
      expect(result.voxels[1]).toBeCloseTo(128, 0);
      expect(result.voxels[2]).toBe(255);
    });
  });
});
