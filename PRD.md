# NRRD Volume Viewer - Product Requirements Document

## Executive Summary

A web-based medical/scientific volume visualization application for viewing NRRD (Nearly Raw Raster Data) files. Built with React, Three.js, and WebGL shaders, the application provides real-time GPU-accelerated volume rendering with comprehensive controls for appearance, quality, cropping, and slice plane viewing.

---

## 1. Product Overview

### 1.1 Purpose

Enable engineers in manufacturing, design, failure-analysis, etc. to visualize and explore 3D volumetric data (CT scans) directly in the browser without specialized software installation.

### 1.2 Target Users

- Medical imaging professionals
- Scientific researchers
- Students studying volumetric data
- Anyone needing to visualize NRRD format 3D data

### 1.3 Key Value Propositions

- Zero installation - runs entirely in browser
- Real-time GPU-accelerated rendering
- Comprehensive visualization controls
- Dual viewport for slice + volume viewing
- Cross-platform compatibility

---

## 2. Core Features

### 2.1 Volume Rendering

#### 2.1.1 Ray Marching Engine

**Description**: GPU-accelerated ray marching through volumetric data with front-to-back compositing.

**Acceptance Criteria**:

- [ ] Renders volume data as semi-transparent density cloud
- [ ] Supports both perspective and orthographic projection
- [ ] Early ray termination at 97% accumulated opacity
- [ ] Maximum ray steps for performance bounds
- [ ] Proper Beer-Lambert opacity correction based on step size

#### 2.1.2 Colormap Selection

**Description**: Multiple scientifically-designed colormaps for data visualization.

**Options**:
| Colormap | Description | Use Case |
|----------|-------------|----------|
| Grayscale | Linear black-to-white | Traditional medical imaging |
| Turbo | Wide hue distribution | General purpose, high contrast |
| Viridis | Perceptually uniform | Scientific visualization |
| Plasma | Dark-to-bright gradient | High dynamic range data |

**Acceptance Criteria**:

- [ ] All four colormaps render correctly
- [ ] Colormap changes apply immediately without reload
- [ ] Colors are perceptually accurate to standard definitions

#### 2.1.3 Opacity Control

**Description**: Global opacity multiplier for volume transparency.

**Specifications**:

- Range: 0.0 to 1.0
- Step: 0.01
- Default: 0.8

**Acceptance Criteria**:

- [ ] Opacity=0 renders volume completely transparent
- [ ] Opacity=1 causes ray to stop on first non-zero voxel within window range
- [ ] Smooth visual transition across opacity range
- [ ] Disabled when isosurface mode is active (grayed out in UI)

#### 2.1.4 Window Leveling

**Description**: Intensity windowing to focus on specific density ranges.

**Specifications**:

- Window Min: 0.0 to 1.0 (default: 0.37)
- Window Max: 0.0 to 1.0 (default: 0.44)
- Interactive histogram visualization

**Acceptance Criteria**:

- [ ] Only voxels within [windowMin, windowMax] are visible
- [ ] Values outside range render as transparent (volume mode) or black (slice mode)
- [ ] Histogram displays 256-bin log-scale distribution
- [ ] Draggable handles update window values in real-time
- [ ] Visual darkening of histogram regions outside selected range

#### 2.1.5 Isosurface Mode

**Description**: Surface rendering at threshold boundaries instead of volume compositing.

**Specifications**:

- Threshold detection at window min and max boundaries
- Binary search refinement (8 iterations) for precise intersection
- Blinn-Phong shading with camera-relative lighting

**Shading Parameters**:

- Ambient: 0.3
- Diffuse: 0.5 (two-sided)
- Specular: 0.2, exponent 32

**Acceptance Criteria**:

- [ ] Renders solid surface at density threshold crossings
- [ ] Lower threshold crossings render orange-red
- [ ] Upper threshold crossings render cyan-blue
- [ ] Proper lighting/shading based on surface normals
- [ ] Disabled when slice plane is enabled
- [ ] Opacity slider disabled when isosurface active

---

### 2.2 Quality Controls

#### 2.2.1 Step Size / Quality

**Description**: Trade-off between rendering quality and performance.

**Options**:
| Multiplier | Quality | Performance |
|------------|---------|-------------|
| 0.25x | Highest | Slowest |
| 0.5x | High | Slow |
| 0.75x | Medium-High | Medium |
| 1x | Medium | Medium |
| 2x | Low | Fast |
| 4x | Lowest | Fastest |

**Default**: 0.25x

**Acceptance Criteria**:

- [ ] Lower multiplier produces smoother rendering
- [ ] Higher multiplier shows more banding/artifacts but renders faster
- [ ] Step size affects Beer-Lambert opacity correction appropriately

#### 2.2.2 Banding Correction (Jitter)

**Description**: Random per-pixel offset to reduce wood-grain banding artifacts.

**Specifications**:

- Range: 0.0 to 1.0
- Default: 1.0 (full correction)
- Label: "Banding Correction"

**Acceptance Criteria**:

- [ ] Jitter=0 shows visible banding artifacts
- [ ] Jitter=1 eliminates most visible banding
- [ ] Noise is temporally stable (no flickering)

#### 2.2.3 Noise Type

**Description**: Algorithm used to generate jitter noise pattern.

**Options**:
| Type | Description |
|------|-------------|
| None | Disable the slider |
| Hash | Basic hash function |
| IGN | Interleaved Gradient Noise (default) |
| Hybrid | IGN + Hash perturbation |

**Acceptance Criteria**:

- [ ] All noise types produce visually distinct patterns
- [ ] IGN provides best quality/performance balance
- [ ] No visible temporal flickering with any noise type

#### 2.2.4 Interpolation Filter

**Description**: Texture sampling method for volume data.

**Options**:
| Filter | Description |
|--------|-------------|
| Nearest | Blocky, preserves exact values |
| Trilinear | Smooth interpolation (default) |

**Acceptance Criteria**:

- [ ] Nearest shows visible voxel boundaries
- [ ] Trilinear produces smooth gradients
- [ ] Filter change applies without reload

#### 2.2.5 Gaussian Blur

**Description**: Pre-processing blur filter applied to volume data.

**Options**:
| Radius | Effect |
|--------|--------|
| 0 | Off (default) |
| 1 | Light smoothing |
| 1.5 | Medium smoothing |
| 2 | Heavy smoothing |

**Implementation**:

- WASM-accelerated separable Gaussian filter
- Web worker execution (non-blocking)
- LRU cache (max 6 entries per volume) (maybe this cache should be reconsidered, knowing there may be multiple (upwards of 10) volumes, this seems untenable)

**Acceptance Criteria**:

- [ ] Blur applies to volume without blocking UI
- [ ] Loading indicator shown during processing
- [ ] Cached results return instantly
- [ ] Visual smoothing proportional to radius

---

### 2.3 Crop Box

#### 2.3.1 Crop Enable

**Description**: Toggle to restrict rendering to a sub-region of the volume.

**Acceptance Criteria**:

- [ ] When disabled, full volume renders
- [ ] When enabled, only crop region renders
- [ ] Wireframe visualization shows crop bounds

#### 2.3.2 Crop Position

**Description**: Center position of the crop box.

**Specifications**:

- X, Y, Z: -0.5 to 0.5
- Step: 0.01
- Default: [0, 0, 0]

**Acceptance Criteria**:

- [ ] Crop box moves smoothly with slider adjustment
- [ ] Wireframe updates in real-time
- [ ] Volume clipping updates immediately

#### 2.3.3 Crop Size

**Description**: Half-extents of the crop box.

**Specifications**:

- X, Y, Z: 0.05 to 0.5
- Step: 0.01
- Default: [0.5, 0.5, 0.5] (full volume)
- Minimum: 0.05 (prevents empty boxes)

**Acceptance Criteria**:

- [ ] Size changes resize crop region symmetrically around center
- [ ] Minimum size prevents zero-volume boxes
- [ ] Wireframe scales appropriately
- [ ] can translate and the box in the scene with a gizmo if the controls are toggled on

#### 2.3.4 Crop Rotation

**Description**: Rotation of the crop box in 3d space

**Specifications**:

- Can manually orient the box into any arbitrary 3d orientation
- Internal: Quaternion representation

**Acceptance Criteria**:

- [ ] Wireframe rotates to show orientation
- [ ] Volume clipping respects rotated bounds
- [ ] Slice plane respects crop rotation
- [ ] can orient the boc in the scene with a gizmo if the controls are toggled on

#### 2.3.5 Crop Wireframe

**Description**: Visual indicator of crop box bounds in 3D viewport.

**Specifications**:

- Color: Cyan
- Style: Line wireframe
- Visibility: Hidden in slice view mode

**Acceptance Criteria**:

- [ ] Wireframe accurately represents crop bounds
- [ ] Not visible when cropbox visbiilty is disabled
- [ ] Hidden during slice view mode

---

### 2.4 Slice Plane

#### 2.4.1 Slice Enable

**Description**: Toggle to show 2D cross-section instead of full volume.

**Acceptance Criteria**:

- [ ] When enabled, shows single plane through volume
- [ ] Dual viewport layout activates (slice left, volume right)
- [ ] Isosurface mode disabled when slice is active

#### 2.4.2 Slice Axis

**Description**: Orientation of the slice plane.

**Options**:
| Value | Axis | View |
|-------|------|------|
| 0 | X | Sagittal |
| 1 | Y | Coronal |
| 2 | Z | Axial (default) |

**Acceptance Criteria**:

- [ ] Plane orients perpendicular to selected axis
- [ ] Camera automatically aligns to view plane
- [ ] Axis change animates smoothly

#### 2.4.3 Slice Position

**Description**: Location of slice along its axis.

**Specifications**:

- Range: -1.0 to 1.0 (would prefer we store these in either noramlized coordinates (0 -> 1) or real world coordinates if the volumes all have a known scale)
- Step: 0.01
- Default: 0 (center)

**Acceptance Criteria**:

- [ ] Slider moves slice through volume
- [ ] Position displays current value
- [ ] Extremes show volume boundaries

#### 2.4.4 Full Plane Mode

**Description**: Option to ignore crop box for slice rendering.

**Specifications**:

- Default: false (respects crop box)

**Acceptance Criteria**:

- [ ] When off, slice respects crop box bounds
- [ ] When on, slice shows full volume cross-section

#### 2.4.5 Slice View Camera

**Description**: Orthographic camera automatically aligned to slice plane.

**Acceptance Criteria**:

- [ ] Camera looks perpendicular to slice plane
- [ ] Rotation disabled in slice viewport
- [ ] Pan and zoom enabled
- [ ] Proper "up" vector for each axis orientation

#### 2.4.6 Slice Plane Helper

**Description**: Visual indicator in 3D viewport showing slice location.

**Acceptance Criteria**:

- [ ] Wireframe plane visible in 3D viewport
- [ ] Updates position with slice position slider
- [ ] Respects crop box rotation

---

### 2.5 Camera Controls

#### 2.5.1 Perspective/Orthographic Toggle

**Description**: Switch between projection modes.

**UI**:

- Button position: Top-right of viewport
- Display: "P" (perspective) / "O" (orthographic)
- Color: Gray (#555) perspective, Green (#4a7) orthographic

**Acceptance Criteria**:

- [ ] Toggle switches projection mode immediately
- [ ] Camera position/orientation preserved across toggle
- [ ] Zoom level converts appropriately between modes
- [ ] No visual flash or jump during transition

#### 2.5.2 Trackball Controls (3D Mode)

**Description**: Free rotation around volume using trackball paradigm.

**Specifications**:

- Rotate Speed: 5
- Zoom Speed: 3
- Pan Speed: 1
- Min Distance: 0.1
- Max Distance: 10

**Acceptance Criteria**:

- [ ] Left-drag rotates view freely
- [ ] Scroll/pinch zooms in/out
- [ ] Right-drag or shift+drag pans
- [ ] Rotation disabled in slice view mode

#### 2.5.3 Camera State Preservation

**Description**: Maintain camera position when switching modes.

**Preserved State**:

- Position (x, y, z)
- Target/look-at point
- Up vector
- Zoom level (converted between modes)

**Acceptance Criteria**:

- [ ] Switching perspective/ortho preserves view
- [ ] Quick toggles don't lose state
- [ ] No stale state from delayed updates

#### 2.5.4 View Cube Navigation

**Description**: Interactive 3D orientation widget for quick camera positioning.

**Position**: Top-right corner of viewport

**Interactive Elements**:
| Element | Views |
|---------|-------|
| 6 Faces | Front, Back, Left, Right, Top, Bottom |
| 5 Corners | Isometric views (excl. axis ball positions) |

**Acceptance Criteria**:

- [ ] Click face/corner animates to that view
- [ ] Hover shows blue highlight
- [ ] Animation duration: 400ms with ease-out
- [ ] Cube rotation mirrors main camera orientation (inverse)

#### 2.5.5 View Cube Axis Indicators

**Description**: Colored axis lines and labeled balls showing orientation.

**Specifications**:
| Axis | Edge Color | Ball Color | Label |
|------|------------|------------|-------|
| X | #cc0000 | #cc0000 | "X" |
| Y | #00aa00 | #00aa00 | "Y" |
| Z | #0044cc | #0044cc | "Z" |

**Acceptance Criteria**:

- [ ] Three colored edges from origin corner
- [ ] Labeled balls at axis endpoints
- [ ] White text labels inside colored balls
- [ ] Remaining 9 wireframe edges are gray (#888)

#### 2.5.6 View Cube Projection Sync

**Description**: View cube renders in same projection mode as main viewport.

**Acceptance Criteria**:

- [ ] Cube renders orthographic when main camera is orthographic
- [ ] Cube renders perspective when main camera is perspective
- [ ] Smooth transition during mode switch

---

### 2.6 File Loading

#### 2.6.1 NRRD Format Support

**Description**: Parse and load NRRD volumetric data files. Should properly follow the nrrd specifications completely.

**Supported Data Types**:

- uint8, int8
- uint16, int16
- uint32, int32
- float16, float32, float64

**Supported Encodings**:

- raw (uncompressed)
- gzip/gz (compressed)

**Acceptance Criteria**:

- [ ] Loads valid NRRD files without error
- [ ] Displays loading indicator during fetch
- [ ] Shows error message for invalid files
- [ ] Handles all listed data types correctly
- [ ] Decompresses gzip data automatically

#### 2.6.2 Data Normalization

**Description**: Convert various data types to GPU-compatible format.

**Acceptance Criteria**:

- [ ] All data types normalize to [0, 1] range
- [ ] Endianness handled correctly
- [ ] No data loss for 8-bit data
- [ ] Reasonable precision for higher bit depths

---

## 3. User Interface

### 3.1 Layout

```
+------------------+--------------------------------+
|                  |                                |
|   Control Panel  |         Viewport(s)           |
|     (200px)      |                                |
|                  |     [P/O]        [ViewCube]   |
|   - Quality      |                                |
|   - Appearance   |                                |
|   - Crop         |                                |
|   - Slice        |                                |
|                  |                                |
+------------------+--------------------------------+
```

**Dual Viewport Mode** (when slice enabled):

```
+------------------+---------------+----------------+
|                  |               |                |
|   Control Panel  | Slice View    | Volume View    |
|                  | (ortho)       | (with helper)  |
|                  |               |                |
+------------------+---------------+----------------+
```

### 3.2 Control Panel Sections

#### Quality Controls

1. Isosurface Mode (checkbox)
2. Step Size (dropdown)
3. Banding Correction (slider 0-1)
4. Noise Type (dropdown)
5. Interpolation (dropdown)
6. Gaussian Blur (dropdown with loading indicator)

#### Appearance Controls

1. Window Leveling (histogram mapper)
2. Opacity (slider 0-1, disabled if isosurface)
3. Colormap (dropdown)

#### Crop Controls

1. Enable (checkbox)
2. Center X/Y/Z (3 sliders)
3. Size X/Y/Z (3 sliders)
4. Rotation Axis (dropdown)
5. Rotation Angle (slider 0-180)

#### Slice Controls

1. Enable (checkbox)
2. Axis (dropdown)
3. Position (slider -1 to 1)
4. Full Plane (checkbox)

### 3.3 Styling

- Dark theme (#2a2a2a background)
- Text: #ccc
- Borders: #555
- Accent (active): #4a7 (green)
- Accent (hover): #5a9ae9 (blue)

---

## 4. Technical Architecture

### 4.1 Technology Stack

- **Framework**: React 18+ with TypeScript
- **3D Rendering**: Three.js via React Three Fiber
- **State Management**: Zustand
- **Shader Language**: GLSL ES 3.0
- **Acceleration**: WASM (Gaussian blur), Web Workers
- **Build**: Vite

### 4.2 Performance Optimizations

- Frame-loop on demand (only render on changes)
- Ref-based uniform updates (avoid React re-renders)
- Early ray termination
- LRU texture cache
- Worker-based blur processing

### 4.3 Key Files

```
src/
├── App.tsx                    # Main application
├── store/
│   └── volumeStore.ts         # Zustand state
├── types/
│   └── volume.ts              # TypeScript interfaces
├── lib/
│   ├── volumeShader.ts        # GLSL shaders
│   ├── constants.ts           # Enums, mappings
│   ├── nrrdParser.ts          # File parsing
│   └── sliceCamera.ts         # Camera utilities
├── components/
│   ├── Viewport.tsx           # Main 3D viewport
│   ├── VolumeRenderer.tsx     # Volume mesh
│   ├── CameraController.tsx   # Camera logic
│   ├── ViewCubeOverlay.tsx    # Navigation widget
│   ├── CropBoxWireframe.tsx   # Crop visualization
│   ├── SlicePlaneHelper.tsx   # Slice indicator
│   └── controls/
│       ├── QualityControls.tsx
│       ├── AppearanceControls.tsx
│       ├── CropControls.tsx
│       └── SliceControls.tsx
└── hooks/
    └── useFilteredVolume.ts   # Blur processing
```

---

## 5. Architecture Patterns

### 5.1 State Ownership Model: Internal vs Global State

**Problem Statement**:
Real-time rendering components (camera, controls) have rapidly updating internal state that must be the source of truth for smooth interaction, but other parts of the UI need to react to this state. Naively syncing bidirectionally creates infinite loops.

**Solution: Unidirectional Sync with Command Pattern**

```
UI → command → camera (true state) → snapshot → store → UI
         ↑                                            │
         └────────────── (no direct write) ──────────┘
```

```
┌─────────────────────────────────────────────────────────────────┐
│                        GLOBAL STORE                              │
│  (Zustand - for UI reactivity and persistence)                  │
│                                                                  │
│  cameraState: { position, target, zoom, projection }  ← SNAPSHOT │
│  commandQueue: Command[]  ← EPHEMERAL, consumed by render       │
│                                                                  │
│  // Only render component calls this                            │
│  setCameraState(partial)                                        │
│                                                                  │
│  // UI calls these to issue commands                            │
│  gotoView(viewName)                                             │
│  setProjection(mode)                                            │
│  resetCamera()                                                  │
└─────────────────────────────────────────────────────────────────┘
                    │                           │
                    │ subscribe                 │ commands
                    │ (read only)               │ (write intents)
                    ▼                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                    RENDER COMPONENT                              │
│  (CameraController - owns actual Three.js objects)              │
│                                                                  │
│  Internal State (refs):                                          │
│  - camera.position, camera.quaternion, controls.target          │
│  - These are the SOURCE OF TRUTH for rendering                  │
│                                                                  │
│  useFrame(() => {                                                │
│    // 1. Consume ALL pending commands (drain queue)             │
│    const cmds = consumePendingCommands();                       │
│    for (const cmd of cmds) applyCommand(cmd);                   │
│                                                                  │
│    // 2. Sync internal state → store (throttled)                │
│    if (shouldSync()) {                                          │
│      setCameraState({                                           │
│        position: camera.position.toArray(),                     │
│        quaternion: camera.quaternion.toArray(),                 │
│      });                                                        │
│    }                                                            │
│  });                                                             │
└─────────────────────────────────────────────────────────────────┘
```

**Key Principles**:

1. **Internal State is Truth**: The Three.js camera/controls objects are the authoritative source. Store state is a _snapshot_, not a live binding. UI reading `cameraState` must accept slightly stale values.

2. **Commands are Ephemeral Events, Not State**: Commands should be treated like events - consumed once and discarded. Use a queue, not a single value:

   ```typescript
   // Store slice
   interface CameraCommandSlice {
     commandQueue: CameraCommand[];

     // UI calls these typed methods (not raw command objects)
     gotoView: (view: ViewName) => void;
     setProjection: (mode: 'perspective' | 'orthographic') => void;
     resetCamera: () => void;

     // Only render component calls this
     consumePendingCommands: () => CameraCommand[];
   }

   // Implementation
   gotoView: (view) => set(s => ({
     commandQueue: [...s.commandQueue, { type: 'gotoView', view }]
   })),

   consumePendingCommands: () => {
     let cmds: CameraCommand[] = [];
     set(s => {
       cmds = s.commandQueue;
       return { commandQueue: [] };
     });
     return cmds;
   },
   ```

3. **Expose Typed API, Not Raw Commands**: UI calls `store.gotoView('front')` not `store.requestCommand({ type: 'gotoView', view: 'front' })`. More typesafe, simpler for consumers.

4. **UI Never Subscribes to Command Queue**: Keep command slice separate or ensure UI components don't select it - prevents unnecessary re-renders on command dispatch.

5. **Throttled Sync Strategies** (choose based on needs):

   ```typescript
   // Time-based: sync every 100-200ms
   const lastSyncRef = useRef(0);
   const shouldSync = () => {
     const now = performance.now();
     if (now - lastSyncRef.current > 100) {
       lastSyncRef.current = now;
       return true;
     }
     return false;
   };

   // Change-based: only if moved significantly
   const shouldSync = () => {
     const dist = camera.position.distanceTo(lastSyncedPosition);
     return dist > 0.01;
   };

   // Interaction-based: sync on controls 'end' event
   controls.addEventListener("end", () => syncToStore());
   ```

6. **Store Snapshot is Approximate**: For logic requiring exact camera state (picking, collision), compute in `useFrame`, not from store.

---

### 5.2 ViewCube Abstraction

**Design Goal**: ViewCube is a pure, reusable widget that:

- Reacts to external camera orientation (reads quaternion)
- Emits view selection events (callback with target position)
- Has no knowledge of the parent scene's camera implementation

**Interface**:

```typescript
interface ViewCubeProps {
  // INPUT: Current camera orientation (updated by parent)
  cameraQuaternion: THREE.Quaternion;

  // OUTPUT: User clicked a view
  onSelectView: (targetPosition: THREE.Vector3) => void;

  // Optional: Match parent projection style
  orthographic?: boolean;
}
```

**Internal Implementation**:

- Maintains its own mini Three.js scene with OrthographicCamera
- Inverts the provided quaternion to rotate the cube (cube appears to rotate opposite to camera)
- Click handlers return predefined positions (VIEWS lookup table)
- No animation logic - just reports user intent

**Parent Responsibility**:

- Provide current camera quaternion via prop
- Handle `onSelectView` by initiating camera animation
- Animation is owned by CameraController, not ViewCube

**Data Flow**:

```
Main Camera rotates → Parent reads quaternion → ViewCube receives prop → Cube visual updates
User clicks ViewCube → onSelectView(position) → Parent issues camera command → CameraController animates
```

---

### 5.3 Camera Mode Switching (Perspective/Orthographic)

**Challenge**: Switching projection modes requires:

1. Replacing the camera object (Perspective ↔ Orthographic)
2. Preserving position, orientation, zoom
3. Avoiding visual flash during transition
4. Handling async timing between React state and Three.js objects

**Solution: Deferred State Machine**

```typescript
// State machine states
type CameraState =
  | { phase: "stable"; mode: "perspective" | "orthographic" }
  | { phase: "transitioning"; targetMode: "perspective" | "orthographic" };

// Preserved state for restoration
interface SavedCameraState {
  position: THREE.Vector3;
  target: THREE.Vector3;
  up: THREE.Vector3;
  orthoZoom: number; // Always maintained, converted from perspective distance
}
```

**Transition Flow**:

```
1. User clicks P/O toggle
   └→ Store: requestCameraCommand({ type: 'setProjection', mode: 'orthographic' })

2. CameraController consumes command in useFrame
   └→ Sets internal flag: needsTransition = true
   └→ Saves current state to savedCameraState ref
   └→ Sets React state: setOrthographic(true)

3. React re-renders, OrthographicCamera mounts with savedCameraState.position
   └→ Camera object changes but hasn't updated matrices yet

4. Next useFrame detects camera type mismatch
   └→ If needsTransition && camera instanceof OrthographicCamera:
       - Apply savedCameraState (position, target, up, zoom)
       - Update projection matrix
       - Clear needsTransition
       - Sync state to store
```

**Key Implementation Details**:

```typescript
// In CameraController
const savedStateRef = useRef<SavedCameraState>({...});
const needsRestoreRef = useRef(false);

useFrame(() => {
  const isOrthoCamera = camera instanceof THREE.OrthographicCamera;
  const cameraTypeMatches = orthographic === isOrthoCamera;

  // Phase: Waiting for camera type to match (React hasn't re-rendered yet)
  if (!cameraTypeMatches) {
    return; // Skip this frame, don't read or write anything
  }

  // Phase: Just transitioned, need to restore
  if (needsRestoreRef.current) {
    camera.position.copy(savedStateRef.current.position);
    camera.up.copy(savedStateRef.current.up);
    if (isOrthoCamera) {
      camera.zoom = savedStateRef.current.orthoZoom;
      camera.updateProjectionMatrix();
    }
    controlsRef.current.target.copy(savedStateRef.current.target);
    controlsRef.current.update();
    needsRestoreRef.current = false;
    return;
  }

  // Phase: Stable - continuously save state and sync to store
  savedStateRef.current.position.copy(camera.position);
  // ... save other state

  // Throttled sync to store
  if (shouldSyncToStore()) {
    store.setCameraState({...});
  }
});
```

**Zoom Conversion Formula**:

```typescript
// Perspective distance ↔ Ortho zoom
const baseOrthoZoom = 300;
const baseDistance = 3.46; // Reference distance

// When in perspective mode, calculate equivalent ortho zoom:
orthoZoom = (baseOrthoZoom * baseDistance) / camera.position.distanceTo(target);

// When in ortho mode, calculate equivalent perspective distance:
perspectiveDistance = (baseOrthoZoom * baseDistance) / camera.zoom;
```

---

### 5.4 Store Schema for Camera State

```typescript
interface CameraStoreSlice {
  // SNAPSHOT: Read-only state synced FROM render component
  // UI can read this but must accept it may be slightly stale
  camera: {
    position: [number, number, number];
    quaternion: [number, number, number, number];
    target: [number, number, number];
    zoom: number;
    projection: "perspective" | "orthographic";
  };

  // COMMAND QUEUE: Ephemeral, consumed by render component each frame
  // UI should NOT subscribe to this (use selector that excludes it)
  _cameraCommands: CameraCommand[];

  // === Actions: Only render component calls this ===
  _setCameraState: (partial: Partial<CameraStoreSlice["camera"]>) => void;
  _consumeCameraCommands: () => CameraCommand[];

  // === Actions: UI calls these typed methods ===
  gotoView: (
    view: "front" | "back" | "left" | "right" | "top" | "bottom"
  ) => void;
  gotoPosition: (position: [number, number, number]) => void;
  setProjection: (mode: "perspective" | "orthographic") => void;
  resetCamera: () => void;
  lookAt: (target: [number, number, number]) => void;
}

// Internal command types (UI doesn't construct these directly)
type CameraCommand =
  | { type: "gotoView"; view: string }
  | { type: "gotoPosition"; position: [number, number, number] }
  | { type: "setProjection"; mode: "perspective" | "orthographic" }
  | { type: "resetCamera" }
  | { type: "lookAt"; target: [number, number, number] };
```

**Implementation Notes**:

- Prefix internal actions with `_` to signal they're not for UI use
- UI selectors should exclude `_cameraCommands` to prevent re-renders:

  ```typescript
  // GOOD: UI subscribes only to snapshot
  const projection = useStore((s) => s.camera.projection);

  // BAD: Would re-render on every command
  const store = useStore();
  ```

---

### 5.5 Alternative: Imperative API via Context

For apps where only a few components need to control the camera, consider bypassing Zustand for commands entirely:

```typescript
// CameraAPI exposed via context
interface CameraAPI {
  gotoView: (view: ViewName) => void;
  setProjection: (mode: "perspective" | "orthographic") => void;
  resetCamera: () => void;
  // Sync method for reading (returns current, not stale)
  getState: () => CameraState;
}

// CameraController creates API and provides via context
function CameraController() {
  const apiRef = useRef<CameraAPI>();

  // Build API that directly manipulates refs
  useEffect(() => {
    apiRef.current = {
      gotoView: (view) => {
        /* set targetPosition ref */
      },
      setProjection: (mode) => {
        /* set pending mode switch */
      },
      getState: () => ({
        position: camera.position.toArray(),
        quaternion: camera.quaternion.toArray(),
      }),
    };
  }, []);

  return <CameraAPIContext.Provider value={apiRef} />;
}

// UI consumption
function ViewCubeOverlay() {
  const cameraAPI = useCameraAPI();
  return <button onClick={() => cameraAPI.gotoView("front")}>Front</button>;
}
```

**When to use this variant**:

- Commands are low-frequency (user clicks, not continuous)
- Don't need to persist/replay commands
- Want to avoid command queue in global store
- Simpler mental model for small teams

---

### 5.6 Pattern Summary: Rendering State Sync

**For any rendering-related state where internal Three.js objects are truth:**

| Aspect           | Pattern                                        |
| ---------------- | ---------------------------------------------- |
| Source of Truth  | Internal refs (Three.js objects)               |
| Store Role       | Snapshot (stale OK) + command queue            |
| UI → Render      | Typed methods enqueue commands                 |
| Render → Store   | Throttled sync in useFrame (~10fps sufficient) |
| Mode Transitions | Deferred restore with type checking            |
| Loop Prevention  | Commands consumed once, one-way data flow      |
| UI Subscriptions | Select snapshot only, not command queue        |

**Practical Checklist**:

- [ ] UI never calls `_setCameraState`, only typed command methods
- [ ] Render component is the only writer of camera snapshot
- [ ] `useFrame` drains entire command queue each frame
- [ ] Sync to store is throttled (time, change, or interaction-based)
- [ ] UI treats store camera state as approximate, not authoritative
- [ ] Logic needing exact camera state lives in `useFrame`, not React

**Apply this pattern to:**

- Camera position/orientation
- Camera projection mode
- Animation state
- Any future interactive 3D controls (e.g., crop box handles, ROI manipulation)

---

## 6. Acceptance Testing Checklist

### 6.1 Volume Rendering

- [ ] Volume loads and displays correctly
- [ ] All 4 colormaps render accurately
- [ ] Opacity slider affects transparency (0=invisible, 1=opaque)
- [ ] Window leveling isolates density ranges
- [ ] Isosurface mode shows solid surfaces

### 6.2 Quality

- [ ] Step size affects quality/performance tradeoff
- [ ] Jitter reduces banding artifacts
- [ ] All noise types work without flickering
- [ ] Interpolation modes visually distinct
- [ ] Gaussian blur smooths volume

### 6.3 Crop Box

- [ ] Enable toggle shows/hides crop
- [ ] Position sliders move crop region
- [ ] Size sliders resize crop region
- [ ] Rotation rotates crop region
- [ ] Wireframe accurately shows bounds

### 6.4 Slice Plane

- [ ] Enable toggle activates slice mode
- [ ] Axis dropdown changes slice orientation
- [ ] Position slider moves slice through volume
- [ ] Full plane mode bypasses crop bounds
- [ ] Dual viewport layout activates

### 6.5 Camera

- [ ] Perspective/orthographic toggle works
- [ ] Camera state preserved across toggle
- [ ] No flash/jump during mode switch
- [ ] Trackball rotation works smoothly
- [ ] View cube navigation animates correctly
- [ ] View cube axis colors correct (R/G/B)

### 6.6 File Loading

- [ ] NRRD files load without error
- [ ] Loading indicator displays
- [ ] Error messages show for invalid files
- [ ] Gzip compression handled

---

## 7. Forward-Compatible Architecture

This section documents architectural decisions made now to enable future multi-volume support, child objects (meshes, ROIs), and multi-viewport layouts without over-building.

### 7.1 Store Structure: Entity-Ready from Day One

**Current implementation uses a single volume, but structure it as if there could be many:**

```typescript
// RECOMMENDED: Entity-based structure (ready for multi-volume)
interface VolumeStore {
  // Even with one volume, use a Record - trivial to add more later
  volumes: Record<VolumeId, VolumeState>;
  activeVolumeId: VolumeId | null;

  // Viewport state keyed by ID (currently just "main")
  viewports: Record<ViewportId, ViewportState>;

  // Actions take IDs, not implicit "the volume"
  updateVolume: (id: VolumeId, partial: Partial<VolumeState>) => void;
  updateViewport: (id: ViewportId, partial: Partial<ViewportState>) => void;
}

// NOT THIS: Flat structure that assumes single volume
interface VolumeStore_BAD {
  opacity: number; // Whose opacity?
  colormap: ColormapType; // Which volume?
  cameraPosition: Vector3; // Which viewport?
}
```

**Why this matters**: When you add a second volume, you don't refactor the store - you just add another entry to the Record.

### 7.2 Volume State Encapsulation

**Group all per-volume settings together:**

```typescript
interface VolumeState {
  id: VolumeId;
  name: string;
  texture3D: THREE.Data3DTexture | null;

  appearance: {
    colormap: ColormapType;
    opacity: number;
    windowMin: number;
    windowMax: number;
  };

  quality: {
    stepMultiplier: number;
    jitter: number;
    noiseType: NoiseType;
    filter: FilterType;
    gaussianRadius: number;
    isosurface: boolean;
  };

  cropBox: CropBox;
  slicePlane: SlicePlane;
}
```

**Benefits**:

- Clear what belongs to a volume vs. what's global
- Easy to duplicate settings when loading a second volume
- Natural place to add `children: { meshes: MeshId[], rois: ROIId[] }` later

### 7.3 Viewport State Separation

**Camera and projection belong to viewports, not volumes:**

```typescript
interface ViewportState {
  id: ViewportId;
  volumeId: VolumeId | null; // Which volume this viewport displays

  // Camera state (internal truth synced here)
  camera: {
    position: [number, number, number];
    quaternion: [number, number, number, number];
    target: [number, number, number];
    zoom: number;
    projection: "perspective" | "orthographic";
  };

  // Command queue for this viewport
  pendingCommand: CameraCommand | null;
}
```

**Why separate**:

- Side-by-side views need independent cameras
- Same volume can be viewed from different angles
- Projection mode is a view concern, not data concern

### 7.4 Component Props: Pass IDs, Not Data

**Components receive IDs and read from store:**

```typescript
// GOOD: Component owns its store subscription
function VolumeRenderer({ volumeId }: { volumeId: VolumeId }) {
  const volume = useVolumeStore(s => s.volumes[volumeId]);
  // ...
}

// GOOD: Viewport is self-contained
function Viewport({ viewportId }: { viewportId: ViewportId }) {
  const viewport = useVolumeStore(s => s.viewports[viewportId]);
  const volume = useVolumeStore(s => s.volumes[viewport.volumeId]);
  // ...
}

// AVOID: Prop drilling all the data
function VolumeRenderer({ texture3D, opacity, colormap, ... }: VolumeRendererProps) {
  // 15 props that all come from store anyway
}
```

**Benefits**:

- Components are reusable with different IDs
- No prop drilling through multiple layers
- Easy to add ViewportB that shows VolumeA

### 7.5 ID Generation Pattern

**Use consistent ID generation from the start:**

```typescript
// Simple but effective
const generateId = () => crypto.randomUUID();

// Or with prefixes for debugging
const generateVolumeId = (): VolumeId =>
  `vol_${crypto.randomUUID().slice(0, 8)}`;
const generateViewportId = (): ViewportId =>
  `vp_${crypto.randomUUID().slice(0, 8)}`;
```

### 7.6 Settings Scope Reference

When adding new settings, consult this table:

| Setting          | Scope        | Rationale                                    |
| ---------------- | ------------ | -------------------------------------------- |
| Colormap         | Per-volume   | Different data needs different visualization |
| Opacity          | Per-volume   | Layering requires independent opacity        |
| Window levels    | Per-volume   | Different modalities have different ranges   |
| Crop box         | Per-volume   | Isolate regions independently                |
| Slice plane      | Per-volume   | Independent slicing per volume               |
| Quality settings | Per-volume   | May want different quality per volume        |
| Camera position  | Per-viewport | Independent viewing angles                   |
| Projection mode  | Per-viewport | Mix ortho and perspective views              |
| Background color | Global       | Consistent scene appearance                  |

### 7.7 Future-Proofing Checklist

When implementing new features, verify:

- [ ] State belongs to correct entity (volume vs viewport vs global)
- [ ] Actions take explicit IDs, not implicit "current"
- [ ] Components receive IDs as props
- [ ] Commands include target ID (viewportId, volumeId)
- [ ] No assumptions about "single volume" or "single viewport" baked in

---

## 8. Future Considerations

### 8.1 Additional Enhancements

- Measurement tools (distance, angle)
- Screenshot/export functionality
- Preset management (save/load settings)
- Animation/4D volume support
- Transfer function editor
- MPR (multi-planar reconstruction)
- Volume registration/alignment

### 8.2 Performance Improvements

- WebGPU renderer option
- Progressive rendering
- Multi-threaded blur processing
- Streaming large volumes
- LOD (level of detail) for distant volumes

---

## Document History

| Version | Date       | Changes                        |
| ------- | ---------- | ------------------------------ |
| 1.0     | 2025-11-26 | Initial PRD based on prototype |
