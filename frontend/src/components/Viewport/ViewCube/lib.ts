import type { QuaternionTuple } from "shared/types/viewport";
import { CanvasTexture, Quaternion, Vector3 } from "three";

export type { QuaternionTuple };
export type CardinalDirection = "up" | "down" | "left" | "right";
export type RollDirection = 1 | -1;

export const ROTATION_INCREMENTS = [15, 30, 45, 90] as const;
export type RotationIncrement = (typeof ROTATION_INCREMENTS)[number];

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

/** Face indices matching BoxGeometry material order */
export const FaceIndex = {
  PositiveX: 0,
  NegativeX: 1,
  PositiveY: 2,
  NegativeY: 3,
  PositiveZ: 4,
  NegativeZ: 5,
} as const;

export type FaceIndex = (typeof FaceIndex)[keyof typeof FaceIndex];

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Rotate the camera quaternion around its view axis (roll).
 *
 * @param currentQ - Current camera quaternion as [x, y, z, w]
 * @param direction - 1 for clockwise, -1 for counter-clockwise
 * @param increment - Rotation increment in degrees
 */
export function getRotatedRollQuaternion(
  currentQ: QuaternionTuple,
  direction: RollDirection,
  increment: RotationIncrement
): QuaternionTuple {
  const q = new Quaternion(...currentQ);
  const viewAxis = new Vector3(0, 0, 1).applyQuaternion(q);

  const rollQ = new Quaternion().setFromAxisAngle(
    viewAxis,
    direction * degreesToRadians(increment)
  );

  const result = rollQ.multiply(q).normalize();
  return [result.x, result.y, result.z, result.w];
}

/**
 * Rotate the camera quaternion in a cardinal direction (pitch/yaw).
 *
 * @param currentQ - Current camera quaternion as [x, y, z, w]
 * @param direction - The cardinal direction to rotate
 * @param increment - Rotation increment in degrees
 */
export function getRotatedCardinalQuaternion(
  currentQ: QuaternionTuple,
  direction: CardinalDirection,
  increment: RotationIncrement
): QuaternionTuple {
  const q = new Quaternion(...currentQ);
  const localX = new Vector3(1, 0, 0).applyQuaternion(q);
  const localY = new Vector3(0, 1, 0).applyQuaternion(q);
  const radians = degreesToRadians(increment);

  const axisAngleMap: Record<CardinalDirection, [Vector3, number]> = {
    up: [localX, -radians],
    down: [localX, radians],
    left: [localY, -radians],
    right: [localY, radians],
  };

  const [axis, angle] = axisAngleMap[direction];
  const rotationQ = new Quaternion().setFromAxisAngle(axis, angle);

  const result = rotationQ.multiply(q).normalize();
  return [result.x, result.y, result.z, result.w];
}

/** Camera quaternions for viewing each face head-on */
const FACE_QUATERNIONS: Record<FaceIndex, () => Quaternion> = {
  [FaceIndex.PositiveX]: () =>
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2),
  [FaceIndex.NegativeX]: () =>
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2),
  [FaceIndex.PositiveY]: () =>
    new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2),
  [FaceIndex.NegativeY]: () =>
    new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2),
  [FaceIndex.PositiveZ]: () => new Quaternion(), // identity - default view
  [FaceIndex.NegativeZ]: () =>
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI),
};

/**
 * Get the camera quaternion for viewing a specific face head-on.
 */
export function getQuaternionForFace(faceIndex: FaceIndex): Quaternion {
  const factory = FACE_QUATERNIONS[faceIndex];
  return factory ? factory() : new Quaternion();
}

const TEXTURE_SIZE = 256;
const TEXTURE_FONT =
  "700 96px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

/**
 * Create a canvas texture for a cube face with label and color.
 */
export function createFaceTexture(
  label: string,
  axisColor: string
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;

  const ctx = canvas.getContext("2d")!;

  // Background
  ctx.fillStyle = axisColor;
  ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  // Inner border
  ctx.strokeStyle = "rgba(0, 0, 0, 0.2)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, TEXTURE_SIZE - 4, TEXTURE_SIZE - 4);

  // Label with shadow
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = "#fff";
  ctx.font = TEXTURE_FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, TEXTURE_SIZE / 2, TEXTURE_SIZE / 2);
  ctx.restore();

  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}
