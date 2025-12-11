varying vec3 vLocalPosition;
varying vec3 vRayDirLocal;

void main() {
  vLocalPosition = position;

  vec3 viewDirWorld = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);

  vRayDirLocal = normalize((inverse(modelMatrix) * vec4(viewDirWorld, 0.0)).xyz);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
