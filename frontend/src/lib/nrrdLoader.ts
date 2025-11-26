import pako from 'pako';

export interface NrrdHeader {
  type: 'uint8' | 'int8' | 'int16' | 'uint16' | 'int32' | 'uint32' | 'float32' | 'float64';
  dimension: number;
  sizes: number[];
  encoding: 'raw' | 'gzip' | 'gz' | 'ascii';
  endian?: 'little' | 'big';
  spacings?: number[];
}

export interface VolumeData {
  header: NrrdHeader;
  data: Uint8Array | Int8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array | Float64Array;
  width: number;
  height: number;
  depth: number;
}

export async function loadNrrd(url: string): Promise<VolumeData> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch NRRD file: ${response.status} ${response.statusText}`);
  }
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Debug: check first bytes
  const firstBytes = new TextDecoder().decode(bytes.slice(0, 20));
  console.log('First 20 bytes:', firstBytes);

  // Find header/data separator (blank line)
  let headerEndIndex = 0;
  for (let i = 0; i < bytes.length - 1; i++) {
    // Check for \n\n
    if (bytes[i] === 10 && bytes[i + 1] === 10) {
      headerEndIndex = i + 2;
      break;
    }
    // Check for \r\n\r\n
    if (bytes[i] === 13 && bytes[i + 1] === 10 && bytes[i + 2] === 13 && bytes[i + 3] === 10) {
      headerEndIndex = i + 4;
      break;
    }
  }

  if (headerEndIndex === 0) {
    throw new Error('Could not find NRRD header separator');
  }

  // Parse header text
  const headerText = new TextDecoder().decode(bytes.slice(0, headerEndIndex));
  const header = parseNrrdHeader(headerText);

  // Extract and decompress data
  let rawData = bytes.slice(headerEndIndex);
  if (header.encoding === 'gzip' || header.encoding === 'gz') {
    rawData = pako.inflate(rawData);
  }

  // Convert to typed array based on data type
  const data = createTypedArray(rawData, header);

  return {
    header,
    data,
    width: header.sizes[0],
    height: header.sizes[1],
    depth: header.sizes[2],
  };
}

function parseNrrdHeader(text: string): NrrdHeader {
  const lines = text.split(/\r?\n/);
  const header: Partial<NrrdHeader> = {};

  // Verify NRRD magic
  if (!lines[0]?.startsWith('NRRD')) {
    throw new Error('Not a valid NRRD file');
  }

  for (const line of lines) {
    if (line.startsWith('#') || !line.includes(':')) continue;
    const colonIndex = line.indexOf(':');
    const key = line.slice(0, colonIndex).trim().toLowerCase();
    const value = line.slice(colonIndex + 1).trim();

    switch (key) {
      case 'type':
        header.type = normalizeType(value);
        break;
      case 'dimension':
        header.dimension = parseInt(value);
        break;
      case 'sizes':
        header.sizes = value.split(/\s+/).map(Number);
        break;
      case 'encoding':
        header.encoding = value.toLowerCase() as NrrdHeader['encoding'];
        break;
      case 'endian':
        header.endian = value.toLowerCase() as 'little' | 'big';
        break;
      case 'spacings':
        header.spacings = value.split(/\s+/).map(Number);
        break;
    }
  }

  if (!header.type || !header.sizes || header.sizes.length < 3) {
    throw new Error('Invalid NRRD header: missing required fields');
  }

  return header as NrrdHeader;
}

function normalizeType(type: string): NrrdHeader['type'] {
  const t = type.toLowerCase();
  if (t === 'uchar' || t === 'unsigned char' || t === 'uint8') return 'uint8';
  if (t === 'char' || t === 'signed char' || t === 'int8') return 'int8';
  if (t === 'ushort' || t === 'unsigned short' || t === 'uint16') return 'uint16';
  if (t === 'short' || t === 'signed short' || t === 'int16') return 'int16';
  if (t === 'uint' || t === 'unsigned int' || t === 'uint32') return 'uint32';
  if (t === 'int' || t === 'signed int' || t === 'int32') return 'int32';
  if (t === 'float') return 'float32';
  if (t === 'double') return 'float64';
  throw new Error(`Unsupported NRRD type: ${type}`);
}

function createTypedArray(buffer: Uint8Array, header: NrrdHeader) {
  const arrayBuffer = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  );

  switch (header.type) {
    case 'uint8':
      return new Uint8Array(arrayBuffer);
    case 'int8':
      return new Int8Array(arrayBuffer);
    case 'int16':
      return new Int16Array(arrayBuffer);
    case 'uint16':
      return new Uint16Array(arrayBuffer);
    case 'int32':
      return new Int32Array(arrayBuffer);
    case 'uint32':
      return new Uint32Array(arrayBuffer);
    case 'float32':
      return new Float32Array(arrayBuffer);
    case 'float64':
      return new Float64Array(arrayBuffer);
    default:
      return new Uint8Array(arrayBuffer);
  }
}
