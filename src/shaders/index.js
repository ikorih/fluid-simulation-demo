/**
 * GLSL Shaders for Fluid Simulation
 */

// ============================================================
// Vertex Shaders
// ============================================================

export const baseVertexShader = `
precision highp float;
attribute vec3 position;
uniform vec2 px;
uniform vec2 boundarySpace;
varying vec2 uv;

void main() {
  uv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position, 1.0);
}
`;

export const mouseVertexShader = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform vec2 center;
uniform vec2 scale;
uniform vec2 px;
varying vec2 vUv;

void main() {
  vec2 pos = position.xy * scale * 2.0 * px + center;
  vUv = uv;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

export const passThroughVertexShader = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

// ============================================================
// Fragment Shaders - Simulation
// ============================================================

export const advectionFragmentShader = `
precision highp float;
uniform sampler2D velocity;
uniform float dt;
uniform bool isBFECC;
uniform vec2 fboSize;
uniform vec2 px;
varying vec2 uv;

void main() {
  vec2 ratio = max(fboSize.x, fboSize.y) / fboSize;

  if (isBFECC == false) {
    vec2 vel = texture2D(velocity, uv).xy;
    vec2 uv2 = uv - vel * dt * ratio;
    vec2 newVel = texture2D(velocity, uv2).xy;
    gl_FragColor = vec4(newVel, 0.0, 0.0);
  } else {
    vec2 spot_new = uv;
    vec2 vel_old = texture2D(velocity, uv).xy;

    vec2 spot_old = spot_new - vel_old * dt * ratio;
    vec2 vel_new1 = texture2D(velocity, spot_old).xy;

    vec2 spot_new2 = spot_old + vel_new1 * dt * ratio;
    vec2 error = spot_new2 - spot_new;

    vec2 spot_new3 = spot_new - error / 2.0;
    vec2 vel_2 = texture2D(velocity, spot_new3).xy;

    vec2 spot_old2 = spot_new3 - vel_2 * dt * ratio;
    vec2 newVel2 = texture2D(velocity, spot_old2).xy * 0.997;

    gl_FragColor = vec4(newVel2, 0.0, 0.0);
  }
}
`;

export const forceFragmentShader = `
precision highp float;
uniform vec2 force;
uniform vec2 center;
uniform vec2 scale;
uniform vec2 px;
varying vec2 vUv;

void main() {
  vec2 circle = (vUv - 0.5) * 2.0;
  float d = 1.0 - min(length(circle), 1.0);
  d *= d;
  gl_FragColor = vec4(force, 0.0, d);
}
`;

export const divergenceFragmentShader = `
precision highp float;
uniform sampler2D velocity;
uniform float dt;
uniform vec2 px;
varying vec2 uv;

void main() {
  float x0 = texture2D(velocity, uv - vec2(px.x, 0)).x;
  float x1 = texture2D(velocity, uv + vec2(px.x, 0)).x;
  float y0 = texture2D(velocity, uv - vec2(0, px.y)).y;
  float y1 = texture2D(velocity, uv + vec2(0, px.y)).y;
  float divergence = (x1 - x0 + y1 - y0) / 2.0;
  gl_FragColor = vec4(divergence / dt);
}
`;

export const poissonFragmentShader = `
precision highp float;
uniform sampler2D pressure;
uniform sampler2D divergence;
uniform vec2 px;
varying vec2 uv;

void main() {
  float p0 = texture2D(pressure, uv + vec2(px.x * 2.0, 0)).r;
  float p1 = texture2D(pressure, uv - vec2(px.x * 2.0, 0)).r;
  float p2 = texture2D(pressure, uv + vec2(0, px.y * 2.0)).r;
  float p3 = texture2D(pressure, uv - vec2(0, px.y * 2.0)).r;
  float div = texture2D(divergence, uv).r;

  float newP = (p0 + p1 + p2 + p3) / 4.0 - div;
  gl_FragColor = vec4(newP);
}
`;

export const pressureFragmentShader = `
precision highp float;
uniform sampler2D pressure;
uniform sampler2D velocity;
uniform vec2 px;
uniform float dt;
varying vec2 uv;

void main() {
  float step = 1.0;

  float p0 = texture2D(pressure, uv + vec2(px.x * step, 0)).r;
  float p1 = texture2D(pressure, uv - vec2(px.x * step, 0)).r;
  float p2 = texture2D(pressure, uv + vec2(0, px.y * step)).r;
  float p3 = texture2D(pressure, uv - vec2(0, px.y * step)).r;

  vec2 v = texture2D(velocity, uv).xy;
  vec2 gradP = vec2(p0 - p1, p2 - p3) * 0.5;
  v = v - gradP * dt;
  gl_FragColor = vec4(v, 0.0, 1.0);
}
`;

// ============================================================
// Fragment Shaders - Output & Effects
// ============================================================

export const outputFragmentShader = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main() {
  vec2 vel = texture2D(velocity, uv).xy;
  float len = length(vel);
  vel = vel * 0.5 + 0.5;

  float r = 0.35 * (1.0 - vel.x);
  float g = vel.y * 0.85;
  float b = vel.x * 1.0;
  vec3 color = vec3(r, g, b);

  color = mix(vec3(0.0), color * 2.0, len);
  gl_FragColor = vec4(color, 1.0);
}
`;

export const blurFragmentShader = `
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 resolution;
uniform float blurSize;
uniform float blurDirection;
uniform float blurQuality;

const float PI2 = 6.28318530718;

void main() {
  vec2 radius = blurSize / resolution;
  vec2 uv = gl_FragCoord.xy / resolution;
  vec4 color = texture2D(tDiffuse, uv);

  float count = 1.0;
  for (float theta = 0.0; theta < PI2; theta += PI2 / 16.0) {
    vec2 dir = vec2(cos(theta), sin(theta)) * radius;
    for (float i = 0.333; i <= 1.0; i += 0.333) {
      color += texture2D(tDiffuse, uv + dir * i);
      count += 1.0;
    }
  }

  color /= count;
  gl_FragColor = color;
}
`;

export const filmGrainFragmentShader = `
precision highp float;
uniform sampler2D tDiffuse;
uniform float intensity;
uniform float time;
varying vec2 vUv;

float rand(vec2 co) {
  return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec4 base = texture2D(tDiffuse, vUv);
  float noise = rand(fract(vUv + time));
  vec3 color = base.rgb + base.rgb * clamp(0.1 + noise, 0.0, 1.0);
  color = mix(base.rgb, color, intensity);
  gl_FragColor = vec4(color, base.a);
}
`;
