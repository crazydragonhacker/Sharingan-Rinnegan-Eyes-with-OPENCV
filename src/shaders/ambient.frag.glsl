precision highp float;

varying vec2 vUv;

uniform vec3 uColor;
uniform float uI;
uniform float uAsp;

void main() {
  vec2 q = (vUv - 0.5) * vec2(2.0 * uAsp, 2.0);
  float g = exp(-length(q - vec2(0.0, -0.1)) * 1.6) * uI;
  gl_FragColor = vec4(uColor * g, 1.0);
}
