import { CanvasTexture, Quaternion, Vector3 } from "three";

export const ROTATION_INCREMENTS = [15, 30, 45, 90] as const;
export type RotationIncrement = (typeof ROTATION_INCREMENTS)[number];

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Rotate the camera quaternion around its view axis (roll)
 * @param currentQ Current camera quaternion as [x, y, z, w]
 * @param direction 1 for clockwise, -1 for counter-clockwise (from camera's perspective)
 * @param increment Rotation increment in degrees
 */
export function getRotatedRollQuaternion(
  currentQ: [number, number, number, number],
  direction: 1 | -1,
  increment: RotationIncrement
): [number, number, number, number] {
  const q = new Quaternion(...currentQ);

  // The view axis is the camera's local Z axis (0, 0, 1) transformed by the quaternion
  const viewAxis = new Vector3(0, 0, 1).applyQuaternion(q);

  // Create a rotation around the view axis
  const rollQ = new Quaternion().setFromAxisAngle(
    viewAxis,
    direction * degreesToRadians(increment)
  );

  // Apply roll rotation to current quaternion
  const newQ = rollQ.multiply(q);
  newQ.normalize();

  return [newQ.x, newQ.y, newQ.z, newQ.w];
}

export type CardinalDirection = "up" | "down" | "left" | "right";

/**
 * Rotate the camera quaternion in a cardinal direction (pitch/yaw)
 * @param currentQ Current camera quaternion as [x, y, z, w]
 * @param direction The cardinal direction to rotate
 * @param increment Rotation increment in degrees
 */
export function getRotatedCardinalQuaternion(
  currentQ: [number, number, number, number],
  direction: CardinalDirection,
  increment: RotationIncrement
): [number, number, number, number] {
  const q = new Quaternion(...currentQ);

  // Get the camera's local axes
  const localX = new Vector3(1, 0, 0).applyQuaternion(q); // Right
  const localY = new Vector3(0, 1, 0).applyQuaternion(q); // Up

  const radians = degreesToRadians(increment);
  let rotationQ: Quaternion;

  switch (direction) {
    case "up":
      // Rotate around camera's local X axis (pitch up)
      rotationQ = new Quaternion().setFromAxisAngle(localX, -radians);
      break;
    case "down":
      // Rotate around camera's local X axis (pitch down)
      rotationQ = new Quaternion().setFromAxisAngle(localX, radians);
      break;
    case "left":
      // Rotate around camera's local Y axis (yaw left)
      rotationQ = new Quaternion().setFromAxisAngle(localY, -radians);
      break;
    case "right":
      // Rotate around camera's local Y axis (yaw right)
      rotationQ = new Quaternion().setFromAxisAngle(localY, radians);
      break;
  }

  const newQ = rotationQ.multiply(q);
  newQ.normalize();
  return [newQ.x, newQ.y, newQ.z, newQ.w];
}

export const AXIS_COLORS = {
  x: "#e53935", // Red
  y: "#43a047", // Green
  z: "#1e88e5", // Blue
} as const;

export const FACE_LABELS = {
  positiveX: "+X",
  negativeX: "-X",
  positiveY: "+Y",
  negativeY: "-Y",
  positiveZ: "+Z",
  negativeZ: "-Z",
} as const;

// Face indices in BoxGeometry material order
export const FACE_INDEX = {
  positiveX: 0,
  negativeX: 1,
  positiveY: 2,
  negativeY: 3,
  positiveZ: 4,
  negativeZ: 5,
} as const;

// Camera quaternions for viewing each face head-on
// These represent the camera orientation when looking at that face
export function getQuaternionForFace(faceIndex: number): Quaternion {
  const q = new Quaternion();

  switch (faceIndex) {
    case FACE_INDEX.positiveX: // Looking at +X face (camera on +X axis, looking toward -X)
      q.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
      break;
    case FACE_INDEX.negativeX: // Looking at -X face (camera on -X axis, looking toward +X)
      q.setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2);
      break;
    case FACE_INDEX.positiveY: // Looking at +Y face (camera on +Y axis, looking down)
      q.setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
      break;
    case FACE_INDEX.negativeY: // Looking at -Y face (camera on -Y axis, looking up)
      q.setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
      break;
    case FACE_INDEX.positiveZ: // Looking at +Z face (camera on +Z axis, looking toward -Z) - default view
      q.identity();
      break;
    case FACE_INDEX.negativeZ: // Looking at -Z face (camera on -Z axis, looking toward +Z)
      q.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
      break;
  }

  return q;
}

export function createFaceTexture(
  label: string,
  axisColor: string
): CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d")!;

  // Solid background
  ctx.fillStyle = axisColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle inner border
  ctx.strokeStyle = "rgba(0, 0, 0, 0.2)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);

  // Text with shadow
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;

  ctx.fillStyle = "#fff";
  ctx.font =
    "700 96px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, size / 2, size / 2);
  ctx.restore();

  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}
