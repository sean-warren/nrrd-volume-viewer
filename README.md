# NRRD Volume Viewer

A web-based medical/scientific volume visualization application for viewing NRRD (Nearly Raw Raster Data) files. Built with React, Three.js, and WebGL shaders, the application provides real-time GPU-accelerated volume rendering with comprehensive controls for appearance, quality, cropping, and slice plane viewing.

## Features

- **Volume Rendering**: GPU-accelerated ray marching with multiple colormaps (Grayscale, Turbo, Viridis, Plasma)
- **Window Leveling**: Interactive histogram-based intensity windowing
- **Isosurface Mode**: Surface rendering with Blinn-Phong shading
- **Crop Box**: Adjustable 3D crop region with rotation support
- **Slice Plane**: 2D cross-section viewing with dual viewport layout
- **Quality Controls**: Adjustable step size, banding correction, interpolation, and Gaussian blur
- **Camera Controls**: Perspective/orthographic toggle, trackball navigation, and interactive ViewCube

## Prerequisites

- Node.js (v18 or higher recommended)
- npm

## Getting Started

### Running the Frontend

```bash
cd frontend
npm install
npm run dev
```

The application will be available at `http://localhost:5173` (or the port shown in the terminal).

## Project Structure

```
├── frontend/           # React + Vite frontend application
│   ├── src/
│   │   ├── components/ # UI components (Viewport, Controls, etc.)
│   │   └── shared/     # Shared utilities, store, and types
│   └── public/         # Static assets and sample NRRD files
├── pkg/                # Compiled WebAssembly module
├── src/                # Rust source (WASM)
└── PRD.md              # Product Requirements Document
```

## Technology Stack

- **Framework**: React 18+ with TypeScript
- **3D Rendering**: Three.js via React Three Fiber
- **State Management**: Zustand
- **Shader Language**: GLSL ES 3.0
- **Acceleration**: WebAssembly (Gaussian blur), Web Workers
- **Build**: Vite

## License

MIT
