varying vec3 vLocalPosition;
varying vec3 vCameraLocal;

void main() {
  vLocalPosition = position;
  // Transform camera from world space to local space using inverse model matrix
  vCameraLocal = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
