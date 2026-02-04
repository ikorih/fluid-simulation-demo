/**
 * Color Scheme Fragment Shaders
 * Each scheme defines a unique visual style for the fluid
 */

// Original OPPO-like (blue/green/teal)
export const ocean = `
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

// Fire/Lava (red/orange/yellow)
export const fire = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main() {
  vec2 vel = texture2D(velocity, uv).xy;
  float len = length(vel);
  vel = vel * 0.5 + 0.5;

  float r = 1.0;
  float g = vel.x * 0.5 + vel.y * 0.4;
  float b = vel.y * 0.15;
  vec3 color = vec3(r, g, b);

  color = mix(vec3(0.0), color * 1.8, len);
  gl_FragColor = vec4(color, 1.0);
}
`;

// Aurora (purple/pink/cyan)
export const aurora = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main() {
  vec2 vel = texture2D(velocity, uv).xy;
  float len = length(vel);
  vel = vel * 0.5 + 0.5;

  float r = vel.y * 0.7 + 0.3;
  float g = vel.x * 0.4 + 0.1;
  float b = 0.9 - vel.x * 0.2;
  vec3 color = vec3(r, g, b);

  color = mix(vec3(0.0), color * 2.0, len);
  gl_FragColor = vec4(color, 1.0);
}
`;

// Neon Cyber (vibrant magenta/cyan)
export const neon = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main() {
  vec2 vel = texture2D(velocity, uv).xy;
  float len = length(vel);
  vel = vel * 0.5 + 0.5;

  float r = vel.x * 0.9 + 0.3;
  float g = 0.1;
  float b = vel.y * 0.9 + 0.4;
  vec3 color = vec3(r, g, b);

  color = mix(vec3(0.0), color * 2.5, len);
  gl_FragColor = vec4(color, 1.0);
}
`;

// Sunset (warm orange/purple gradient)
export const sunset = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main() {
  vec2 vel = texture2D(velocity, uv).xy;
  float len = length(vel);
  vel = vel * 0.5 + 0.5;

  float r = 1.0 - vel.y * 0.2;
  float g = vel.x * 0.4 + 0.15;
  float b = vel.y * 0.55 + 0.25;
  vec3 color = vec3(r, g, b);

  color = mix(vec3(0.0), color * 2.0, len);
  gl_FragColor = vec4(color, 1.0);
}
`;

// Emerald (green/teal)
export const emerald = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main() {
  vec2 vel = texture2D(velocity, uv).xy;
  float len = length(vel);
  vel = vel * 0.5 + 0.5;

  float r = vel.x * 0.2;
  float g = vel.y * 0.75 + 0.25;
  float b = vel.x * 0.5 + 0.2;
  vec3 color = vec3(r, g, b);

  color = mix(vec3(0.0), color * 2.2, len);
  gl_FragColor = vec4(color, 1.0);
}
`;

// Gold (golden/bronze metallic)
export const gold = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main() {
  vec2 vel = texture2D(velocity, uv).xy;
  float len = length(vel);
  vel = vel * 0.5 + 0.5;

  float r = 1.0;
  float g = vel.x * 0.45 + 0.45;
  float b = vel.y * 0.15;
  vec3 color = vec3(r, g, b);

  color = mix(vec3(0.0), color * 1.8, len);
  gl_FragColor = vec4(color, 1.0);
}
`;

// Monochrome (elegant grayscale)
export const mono = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main() {
  vec2 vel = texture2D(velocity, uv).xy;
  float len = length(vel);

  float brightness = len * 2.5;
  vec3 color = vec3(brightness);

  gl_FragColor = vec4(color, 1.0);
}
`;

// Blood (deep red/crimson)
export const blood = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main() {
  vec2 vel = texture2D(velocity, uv).xy;
  float len = length(vel);
  vel = vel * 0.5 + 0.5;

  float r = 0.8 + vel.x * 0.2;
  float g = vel.y * 0.15;
  float b = vel.x * 0.1 + 0.05;
  vec3 color = vec3(r, g, b);

  color = mix(vec3(0.0), color * 1.6, len);
  gl_FragColor = vec4(color, 1.0);
}
`;

// Ice (cold blue/white)
export const ice = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main() {
  vec2 vel = texture2D(velocity, uv).xy;
  float len = length(vel);
  vel = vel * 0.5 + 0.5;

  float r = vel.x * 0.4 + 0.5;
  float g = vel.y * 0.5 + 0.6;
  float b = 1.0;
  vec3 color = vec3(r, g, b);

  color = mix(vec3(0.0), color * 1.5, len);
  gl_FragColor = vec4(color, 1.0);
}
`;

// Export all schemes as a map
export const ColorSchemes = {
  ocean,
  fire,
  aurora,
  neon,
  sunset,
  emerald,
  gold,
  mono,
  blood,
  ice
};

export default ColorSchemes;
