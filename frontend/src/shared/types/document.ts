import type { ColormapName } from "components/TransferFunctionEditor/colormaps";

// Branded ID types for type safety
export type DocumentId = string & { readonly __brand: "DocumentId" };
export type DataId = string & { readonly __brand: "DataId" };
export type ProjectId = string & { readonly __brand: "ProjectId" };

// Object type discriminator - extend this union as new types are added
export type DocumentObjectType = "volume";

// Base interface - shared across all document object types
interface DocumentObjectBase {
  id: DocumentId;
  type: DocumentObjectType;
  name: string;
  parentId: DocumentId | null; // null = root level
  dataId: DataId; // reference to cached data
}

// Crop box settings (per-object)
export interface CropBoxSettings {
  enabled: boolean;
  showBounds: boolean;
  center: [number, number, number]; // normalized [0,1]
  orientation: [number, number, number, number]; // quaternion
  extents: [number, number, number]; // full size [0,1]
}

// Volume-specific settings (appearance)
export interface VolumeSettings {
  colormap: ColormapName;
  colormapMin: number;
  colormapMax: number;
  opacity: number;
  rangeMin: number;
  rangeMax: number;
  cropBox: CropBoxSettings;
}

// Volume document
export interface VolumeDocument extends DocumentObjectBase {
  type: "volume";
  settings: VolumeSettings;
  // Slice positions per axis (document remembers for 2D views)
  slicePositions: {
    x: number;
    y: number;
    z: number;
  };
}

// Discriminated union - extend as new document types are added
export type DocumentObject = VolumeDocument;

// Type guard
export function isVolumeDocument(doc: DocumentObject): doc is VolumeDocument {
  return doc.type === "volume";
}

// Data metadata (stored in Redux, per-dataId)
export interface DataMetadata {
  // Volume-specific (other types may have different fields)
  shape?: [number, number, number];
  voxelSize?: number;
  histogram?: number[];

  // Gradient computation status
  gradientStatus?: {
    computing: boolean;
    progress: number;
    stage: string;
  };

  // Loading state
  status: "pending" | "loading" | "loaded" | "error";
  loadProgress: number;
  errorMessage?: string;
}

// Default settings
export const defaultCropBoxSettings: CropBoxSettings = {
  enabled: false,
  showBounds: false,
  center: [0.5, 0.5, 0.5],
  orientation: [1, 0, 0, 0],
  extents: [1, 1, 1],
};

export const defaultVolumeSettings: VolumeSettings = {
  colormap: "turbo",
  colormapMin: 0,
  colormapMax: 1,
  opacity: 0.8,
  rangeMin: 0.5,
  rangeMax: 1.0,
  cropBox: defaultCropBoxSettings,
};

// ID generators
export function generateDocumentId(): DocumentId {
  return `doc_${crypto.randomUUID()}` as DocumentId;
}

export function generateDataId(): DataId {
  return `data_${crypto.randomUUID()}` as DataId;
}

export function generateProjectId(): ProjectId {
  return `proj_${crypto.randomUUID()}` as ProjectId;
}
