import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  DataId,
  DataMetadata,
  DocumentId,
  DocumentObject,
  ProjectId,
  VolumeDocument,
  VolumeSettings,
} from "shared/types/document";
import { generateProjectId } from "shared/types/document";

export interface ProjectState {
  id: ProjectId;
  name: string;
  documents: {
    byId: Record<DocumentId, DocumentObject>;
    allIds: DocumentId[];
    rootIds: DocumentId[]; // top-level documents (no parent)
  };
  dataMetadata: Record<DataId, DataMetadata>;
}

const initialState: ProjectState = {
  id: generateProjectId(),
  name: "Untitled Project",
  documents: {
    byId: {},
    allIds: [],
    rootIds: [],
  },
  dataMetadata: {},
};

export const projectSlice = createSlice({
  name: "project",
  initialState,
  reducers: {
    // Project metadata
    setProjectName: (state, action: PayloadAction<string>) => {
      state.name = action.payload;
    },

    // Document operations
    addDocument: (state, action: PayloadAction<DocumentObject>) => {
      const doc = action.payload;
      state.documents.byId[doc.id] = doc;
      state.documents.allIds.push(doc.id);
      if (doc.parentId === null) {
        state.documents.rootIds.push(doc.id);
      }
    },

    updateDocument: {
      reducer: (
        state,
        action: PayloadAction<{
          id: DocumentId;
          changes: Partial<DocumentObject>;
        }>
      ) => {
        const { id, changes } = action.payload;
        const doc = state.documents.byId[id];
        if (doc) {
          state.documents.byId[id] = { ...doc, ...changes } as DocumentObject;
        }
      },
      prepare: (id: DocumentId, changes: Partial<DocumentObject>) => ({
        payload: { id, changes },
      }),
    },

    // Volume-specific settings update
    updateVolumeSettings: {
      reducer: (
        state,
        action: PayloadAction<{
          id: DocumentId;
          settings: Partial<VolumeSettings>;
        }>
      ) => {
        const { id, settings } = action.payload;
        const doc = state.documents.byId[id];
        if (doc && doc.type === "volume") {
          (doc as VolumeDocument).settings = {
            ...(doc as VolumeDocument).settings,
            ...settings,
          };
        }
      },
      prepare: (id: DocumentId, settings: Partial<VolumeSettings>) => ({
        payload: { id, settings },
      }),
    },

    removeDocument: (state, action: PayloadAction<DocumentId>) => {
      const id = action.payload;
      const doc = state.documents.byId[id];
      if (!doc) return;

      // Remove from byId
      delete state.documents.byId[id];

      // Remove from allIds
      state.documents.allIds = state.documents.allIds.filter((i) => i !== id);

      // Remove from rootIds if it was a root
      if (doc.parentId === null) {
        state.documents.rootIds = state.documents.rootIds.filter(
          (i) => i !== id
        );
      }
    },

    // Data metadata operations
    setDataMetadata: {
      reducer: (
        state,
        action: PayloadAction<{ dataId: DataId; metadata: DataMetadata }>
      ) => {
        const { dataId, metadata } = action.payload;
        state.dataMetadata[dataId] = metadata;
      },
      prepare: (dataId: DataId, metadata: DataMetadata) => ({
        payload: { dataId, metadata },
      }),
    },

    updateDataMetadata: {
      reducer: (
        state,
        action: PayloadAction<{
          dataId: DataId;
          changes: Partial<DataMetadata>;
        }>
      ) => {
        const { dataId, changes } = action.payload;
        const existing = state.dataMetadata[dataId];
        if (existing) {
          state.dataMetadata[dataId] = { ...existing, ...changes };
        }
      },
      prepare: (dataId: DataId, changes: Partial<DataMetadata>) => ({
        payload: { dataId, changes },
      }),
    },

    setDataLoadingStatus: {
      reducer: (
        state,
        action: PayloadAction<{
          dataId: DataId;
          status: DataMetadata["status"];
          progress?: number;
          errorMessage?: string;
        }>
      ) => {
        const { dataId, status, progress, errorMessage } = action.payload;
        const existing = state.dataMetadata[dataId];
        if (existing) {
          existing.status = status;
          if (progress !== undefined) existing.loadProgress = progress;
          if (errorMessage !== undefined) existing.errorMessage = errorMessage;
        }
      },
      prepare: (
        dataId: DataId,
        status: DataMetadata["status"],
        progress?: number,
        errorMessage?: string
      ) => ({
        payload: { dataId, status, progress, errorMessage },
      }),
    },
  },
});

export const {
  setProjectName,
  addDocument,
  updateDocument,
  updateVolumeSettings,
  removeDocument,
  setDataMetadata,
  updateDataMetadata,
  setDataLoadingStatus,
} = projectSlice.actions;

// Selectors
type StateWithProject = { project: ProjectState };

export const selectProject = (state: StateWithProject) => state.project;

export const selectProjectName = (state: StateWithProject) =>
  state.project.name;

export const selectDocuments = (state: StateWithProject) =>
  state.project.documents.byId;

export const selectDocumentIds = (state: StateWithProject) =>
  state.project.documents.allIds;

export const selectRootDocumentIds = (state: StateWithProject) =>
  state.project.documents.rootIds;

export const selectDocumentById = (
  state: StateWithProject,
  id: DocumentId | null
) => (id ? state.project.documents.byId[id] : undefined);

export const selectDataMetadata = (state: StateWithProject, dataId: DataId) =>
  state.project.dataMetadata[dataId];

export const selectAllDataMetadata = (state: StateWithProject) =>
  state.project.dataMetadata;

export default projectSlice.reducer;
