import { OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";

// Camera positions for each view (distance of 2.5 from origin)
const VIEWS: Record<string, THREE.Vector3> = {
  front: new THREE.Vector3(0, 0, 2.5),
  back: new THREE.Vector3(0, 0, -2.5),
  right: new THREE.Vector3(2.5, 0, 0),
  left: new THREE.Vector3(-2.5, 0, 0),
  top: new THREE.Vector3(0, 2.5, 0),
  bottom: new THREE.Vector3(0, -2.5, 0),
  // Corners
  frontTopRight: new THREE.Vector3(1.5, 1.5, 1.5),
  frontTopLeft: new THREE.Vector3(-1.5, 1.5, 1.5),
  frontBottomRight: new THREE.Vector3(1.5, -1.5, 1.5),
  frontBottomLeft: new THREE.Vector3(-1.5, -1.5, 1.5),
  backTopRight: new THREE.Vector3(1.5, 1.5, -1.5),
  backTopLeft: new THREE.Vector3(-1.5, 1.5, -1.5),
  backBottomRight: new THREE.Vector3(1.5, -1.5, -1.5),
  backBottomLeft: new THREE.Vector3(-1.5, -1.5, -1.5),
};

// Memoized text textures with optional color and size
const textureCache = new Map<string, THREE.Texture>();
function getTextTexture(
  text: string,
  color = "#ffffff",
  size = 64
): THREE.Texture {
  const key = `${text}-${color}-${size}`;
  if (!textureCache.has(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = color;
    ctx.font = `bold ${Math.floor(size * 0.56)}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, size / 2, size / 2);
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    textureCache.set(key, texture);
  }
  return textureCache.get(key)!;
}

interface FaceProps {
  position: [number, number, number];
  rotation: [number, number, number];
  label: string;
  viewKey: string;
  onSelect: (viewKey: string) => void;
}

function Face({ position, rotation, label, viewKey, onSelect }: FaceProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <group position={position} rotation={rotation}>
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(viewKey);
        }}
      >
        <planeGeometry args={[0.85, 0.85]} />
        <meshBasicMaterial
          color={hovered ? "#5a9ae9" : "#4a4a4a"}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Label */}
      <sprite position={[0, 0, 0.01]} scale={[0.5, 0.5, 1]}>
        <spriteMaterial
          map={getTextTexture(label)}
          transparent
          depthTest={false}
        />
      </sprite>
    </group>
  );
}

interface CornerProps {
  position: [number, number, number];
  viewKey: string;
  onSelect: (viewKey: string) => void;
}

function Corner({ position, viewKey, onSelect }: CornerProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <mesh
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(viewKey);
      }}
    >
      <sphereGeometry args={[0.1, 12, 12]} />
      <meshBasicMaterial color={hovered ? "#5a9ae9" : "#666"} />
    </mesh>
  );
}

interface AxisBallProps {
  position: [number, number, number];
  color: string;
  label: string;
}

function AxisBall({ position, color, label }: AxisBallProps) {
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <sprite scale={[0.22, 0.22, 1]}>
        <spriteMaterial
          map={getTextTexture(label, "#ffffff", 64)}
          transparent
          depthTest={false}
        />
      </sprite>
    </group>
  );
}

function CubeWireframe() {
  const edges = useMemo(() => {
    const origin = new THREE.Vector3(-0.5, -0.5, -0.5);

    // Define all 12 edges of a cube, grouped by which axis they're parallel to
    // X-axis edges (4 total, 1 colored at origin)
    const xEdges = [
      // Origin edge - colored red
      {
        start: origin.clone(),
        end: new THREE.Vector3(0.5, -0.5, -0.5),
        color: "#cc0000",
      },
      // Other 3 X edges - gray
      {
        start: new THREE.Vector3(-0.5, 0.5, -0.5),
        end: new THREE.Vector3(0.5, 0.5, -0.5),
        color: "#888",
      },
      {
        start: new THREE.Vector3(-0.5, -0.5, 0.5),
        end: new THREE.Vector3(0.5, -0.5, 0.5),
        color: "#888",
      },
      {
        start: new THREE.Vector3(-0.5, 0.5, 0.5),
        end: new THREE.Vector3(0.5, 0.5, 0.5),
        color: "#888",
      },
    ];

    // Y-axis edges (4 total, 1 colored at origin)
    const yEdges = [
      // Origin edge - colored green
      {
        start: origin.clone(),
        end: new THREE.Vector3(-0.5, 0.5, -0.5),
        color: "#00aa00",
      },
      // Other 3 Y edges - gray
      {
        start: new THREE.Vector3(0.5, -0.5, -0.5),
        end: new THREE.Vector3(0.5, 0.5, -0.5),
        color: "#888",
      },
      {
        start: new THREE.Vector3(-0.5, -0.5, 0.5),
        end: new THREE.Vector3(-0.5, 0.5, 0.5),
        color: "#888",
      },
      {
        start: new THREE.Vector3(0.5, -0.5, 0.5),
        end: new THREE.Vector3(0.5, 0.5, 0.5),
        color: "#888",
      },
    ];

    // Z-axis edges (4 total, 1 colored at origin)
    const zEdges = [
      // Origin edge - colored blue
      {
        start: origin.clone(),
        end: new THREE.Vector3(-0.5, -0.5, 0.5),
        color: "#0044cc",
      },
      // Other 3 Z edges - gray
      {
        start: new THREE.Vector3(0.5, -0.5, -0.5),
        end: new THREE.Vector3(0.5, -0.5, 0.5),
        color: "#888",
      },
      {
        start: new THREE.Vector3(-0.5, 0.5, -0.5),
        end: new THREE.Vector3(-0.5, 0.5, 0.5),
        color: "#888",
      },
      {
        start: new THREE.Vector3(0.5, 0.5, -0.5),
        end: new THREE.Vector3(0.5, 0.5, 0.5),
        color: "#888",
      },
    ];

    const allEdges = [...xEdges, ...yEdges, ...zEdges];

    return allEdges.map((edge) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        edge.start,
        edge.end,
      ]);
      return new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({ color: edge.color })
      );
    });
  }, []);

  return (
    <group>
      {edges.map((edge, i) => (
        <primitive key={i} object={edge} />
      ))}
      {/* Axis endpoint balls with labels */}
      <AxisBall position={[0.5, -0.5, -0.5]} color="#cc0000" label="X" />
      <AxisBall position={[-0.5, 0.5, -0.5]} color="#00aa00" label="Y" />
      <AxisBall position={[-0.5, -0.5, 0.5]} color="#0044cc" label="Z" />
    </group>
  );
}

interface ViewCubeSceneProps {
  quaternion: THREE.Quaternion;
  onSelectView: (position: THREE.Vector3) => void;
}

function ViewCubeScene({ quaternion, onSelectView }: ViewCubeSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { invalidate } = useThree();

  // Sync cube rotation with main camera (inverse)
  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.quaternion.copy(quaternion).invert();
      invalidate();
    }
  });

  const handleSelect = (viewKey: string) => {
    const targetPosition = VIEWS[viewKey];
    if (targetPosition) {
      onSelectView(targetPosition.clone());
    }
  };

  return (
    <group ref={groupRef}>
      {/* Faces */}
      <Face
        position={[0, 0, 0.5]}
        rotation={[0, 0, 0]}
        label="F"
        viewKey="front"
        onSelect={handleSelect}
      />
      <Face
        position={[0, 0, -0.5]}
        rotation={[0, Math.PI, 0]}
        label="K"
        viewKey="back"
        onSelect={handleSelect}
      />
      <Face
        position={[0.5, 0, 0]}
        rotation={[0, Math.PI / 2, 0]}
        label="R"
        viewKey="right"
        onSelect={handleSelect}
      />
      <Face
        position={[-0.5, 0, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        label="L"
        viewKey="left"
        onSelect={handleSelect}
      />
      <Face
        position={[0, 0.5, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        label="T"
        viewKey="top"
        onSelect={handleSelect}
      />
      <Face
        position={[0, -0.5, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        label="U"
        viewKey="bottom"
        onSelect={handleSelect}
      />

      {/* Corners (excluding axis ball positions) */}
      <Corner
        position={[0.5, 0.5, 0.5]}
        viewKey="frontTopRight"
        onSelect={handleSelect}
      />
      <Corner
        position={[-0.5, 0.5, 0.5]}
        viewKey="frontTopLeft"
        onSelect={handleSelect}
      />
      <Corner
        position={[0.5, -0.5, 0.5]}
        viewKey="frontBottomRight"
        onSelect={handleSelect}
      />
      <Corner
        position={[0.5, 0.5, -0.5]}
        viewKey="backTopRight"
        onSelect={handleSelect}
      />
      <Corner
        position={[-0.5, -0.5, -0.5]}
        viewKey="backBottomLeft"
        onSelect={handleSelect}
      />

      {/* Wireframe with colored axis edges */}
      <CubeWireframe />
    </group>
  );
}

interface ViewCubeOverlayProps {
  cameraQuaternion: THREE.Quaternion;
  onSelectView: (position: THREE.Vector3) => void;
  orthographic?: boolean;
}

export function ViewCubeOverlay({
  cameraQuaternion,
  onSelectView,
  orthographic = false,
}: ViewCubeOverlayProps) {
  return (
    <div
      style={{
        position: "absolute",
        top: "10px",
        right: "10px",
        width: "120px",
        height: "120px",
        pointerEvents: "auto",
        borderRadius: "8px",
        overflow: "hidden",
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 2.5], fov: 45 }}
        gl={{ alpha: true, antialias: true }}
        frameloop="demand"
      >
        {orthographic && (
          <OrthographicCamera
            makeDefault
            position={[0, 0, 2.5]}
            zoom={50}
            near={-100}
            far={100}
          />
        )}
        <ViewCubeScene
          quaternion={cameraQuaternion}
          onSelectView={onSelectView}
        />
      </Canvas>
    </div>
  );
}
