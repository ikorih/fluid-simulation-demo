/**
 * Fluid Simulation - OPPO Style (Faithful Recreation)
 * Based on Navier-Stokes equations
 * Using Three.js r160
 */

// ============================================================
// Configuration (Same as OPPO)
// ============================================================
const FluidConfig = {
  options: {
    blur_scale: 150,
    blur_direction: 16,
    blur_quality: 3,
    film_grain: 0.4,
    iterations_poisson: 16,
    mouse_force: 3,
    resolution: 0.25,
    cursor_size: 100,
    isBounce: false,
    dt: 0.016666666,
    fluidDecay: 0.99,
    BFECC: true
  }
};

// Pingpong utility function (same as OPPO's e1.pingpong)
function pingpong(t, len) {
  return len - Math.abs((t % (len * 2)) - len);
}

// ============================================================
// Shaders (Exact copy from OPPO)
// ============================================================

// Base vertex shader for simulation (Xh in OPPO)
const baseVertexShader = `
precision highp float;
attribute vec3 position;
uniform vec2 px;
uniform vec2 boundarySpace;
varying vec2 uv;

void main(){
    uv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position, 1.0);
}
`;

// Mouse/Force vertex shader (Qg in OPPO)
const mouseVertexShader = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform vec2 center;
uniform vec2 scale;
uniform vec2 px;
varying vec2 vUv;

void main(){
    vec2 pos = position.xy * scale * 2.0 * px + center;
    vUv = uv;
    gl_Position = vec4(pos, 0.0, 1.0);
}
`;

// Force fragment shader (e0 in OPPO)
const forceFragmentShader = `
precision highp float;
uniform vec2 force;
uniform vec2 center;
uniform vec2 scale;
uniform vec2 px;
varying vec2 vUv;

void main(){
    vec2 circle = (vUv - 0.5) * 2.0;
    float d = 1.0 - min(length(circle), 1.0);
    d *= d;
    gl_FragColor = vec4(force, 0.0, d);
}
`;

// Advection fragment shader with BFECC (Kg in OPPO)
const advectionFragmentShader = `
precision highp float;
uniform sampler2D velocity;
uniform float dt;
uniform bool isBFECC;
uniform vec2 fboSize;
uniform vec2 px;
varying vec2 uv;

void main(){
    vec2 ratio = max(fboSize.x, fboSize.y) / fboSize;

    if(isBFECC == false){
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

// Divergence fragment shader (IE in OPPO)
const divergenceFragmentShader = `
precision highp float;
uniform sampler2D velocity;
uniform float dt;
uniform vec2 px;
varying vec2 uv;

void main(){
    float x0 = texture2D(velocity, uv-vec2(px.x, 0)).x;
    float x1 = texture2D(velocity, uv+vec2(px.x, 0)).x;
    float y0 = texture2D(velocity, uv-vec2(0, px.y)).y;
    float y1 = texture2D(velocity, uv+vec2(0, px.y)).y;
    float divergence = (x1-x0 + y1-y0) / 2.0;
    gl_FragColor = vec4(divergence / dt);
}
`;

// Poisson pressure solver fragment shader (DE in OPPO)
const poissonFragmentShader = `
precision highp float;
uniform sampler2D pressure;
uniform sampler2D divergence;
uniform vec2 px;
varying vec2 uv;

void main(){
    float p0 = texture2D(pressure, uv+vec2(px.x * 2.0,  0)).r;
    float p1 = texture2D(pressure, uv-vec2(px.x * 2.0, 0)).r;
    float p2 = texture2D(pressure, uv+vec2(0, px.y * 2.0 )).r;
    float p3 = texture2D(pressure, uv-vec2(0, px.y * 2.0 )).r;
    float div = texture2D(divergence, uv).r;

    float newP = (p0 + p1 + p2 + p3) / 4.0 - div;
    gl_FragColor = vec4(newP);
}
`;

// Pressure gradient subtraction fragment shader (OE in OPPO)
const pressureFragmentShader = `
precision highp float;
uniform sampler2D pressure;
uniform sampler2D velocity;
uniform vec2 px;
uniform float dt;
varying vec2 uv;

void main(){
    float step = 1.0;

    float p0 = texture2D(pressure, uv+vec2(px.x * step, 0)).r;
    float p1 = texture2D(pressure, uv-vec2(px.x * step, 0)).r;
    float p2 = texture2D(pressure, uv+vec2(0, px.y * step)).r;
    float p3 = texture2D(pressure, uv-vec2(0, px.y * step)).r;

    vec2 v = texture2D(velocity, uv).xy;
    vec2 gradP = vec2(p0 - p1, p2 - p3) * 0.5;
    v = v - gradP * dt;
    gl_FragColor = vec4(v, 0.0, 1.0);
}
`;

// Output/visualization fragment shader (UE in OPPO)
const outputFragmentShader = `
precision highp float;
uniform sampler2D velocity;
uniform float colorScale;
varying vec2 uv;

void main(){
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

// Blur fragment shader
const blurFragmentShader = `
precision highp float;
uniform sampler2D tDiffuse;
uniform vec2 resolution;
uniform float blurSize;
uniform float blurDirection;
uniform float blurQuality;

const float PI2 = 6.28318530718;

void main(){
    vec2 radius = blurSize/resolution;
    vec2 uv = gl_FragCoord.xy/resolution;
    vec4 color = texture2D(tDiffuse, uv);

    float count = 1.0;
    for(float theta=0.0; theta<PI2; theta+=PI2/16.0){
        vec2 dir = vec2(cos(theta), sin(theta)) * radius;
        for(float i=0.333; i<=1.0; i+=0.333){
            color += texture2D(tDiffuse, uv+dir*i);
            count += 1.0;
        }
    }

    color /= count;
    gl_FragColor = color;
}
`;

// Film grain fragment shader
const filmGrainFragmentShader = `
precision highp float;
uniform sampler2D tDiffuse;
uniform float intensity;
uniform float time;
varying vec2 vUv;

float rand(vec2 co){
    return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

void main(){
    vec4 base = texture2D(tDiffuse, vUv);
    float noise = rand(fract(vUv + time));
    vec3 color = base.rgb + base.rgb * clamp(0.1 + noise, 0.0, 1.0);
    color = mix(base.rgb, color, intensity);
    gl_FragColor = vec4(color, base.a);
}
`;

// Pass-through vertex shader for post-processing
const passThroughVertexShader = `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
varying vec2 vUv;

void main(){
    vUv = uv;
    gl_Position = vec4(position, 1.0);
}
`;

// ============================================================
// Base Simulation Pass Class (Gl in OPPO)
// ============================================================
class SimulationPass {
  constructor(params) {
    this.props = params;
    this.uniforms = params.material?.uniforms;
  }

  init() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    if (this.uniforms) {
      this.material = new THREE.RawShaderMaterial(this.props.material);
      this.geometry = new THREE.PlaneGeometry(2, 2);
      this.plane = new THREE.Mesh(this.geometry, this.material);
      this.scene.add(this.plane);
    }
  }

  update() {
    this.props.common.renderer.setRenderTarget(this.props.output);
    this.props.common.renderer.render(this.scene, this.camera);
    this.props.common.renderer.setRenderTarget(null);
  }
}

// ============================================================
// Advection Pass (PE in OPPO)
// ============================================================
class AdvectionPass extends SimulationPass {
  constructor(params) {
    super({
      common: params.common,
      material: {
        vertexShader: baseVertexShader,
        fragmentShader: advectionFragmentShader,
        uniforms: {
          boundarySpace: { value: params.cellScale },
          px: { value: params.cellScale },
          fboSize: { value: params.fboSize },
          velocity: { value: params.src.texture },
          dt: { value: params.dt },
          isBFECC: { value: true }
        }
      },
      output: params.dst
    });
    this.init();
  }

  init() {
    super.init();
    this.createBoundary();
  }

  createBoundary() {
    const geometry = new THREE.BufferGeometry();
    const vertices = new Float32Array([
      -1, -1, 0,  -1, 1, 0,
      -1, 1, 0,   1, 1, 0,
      1, 1, 0,    1, -1, 0,
      1, -1, 0,   -1, -1, 0
    ]);
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

    const material = new THREE.RawShaderMaterial({
      vertexShader: baseVertexShader,
      fragmentShader: advectionFragmentShader,
      uniforms: this.uniforms
    });

    this.line = new THREE.LineSegments(geometry, material);
    this.scene.add(this.line);
  }

  update(options) {
    this.uniforms.dt.value = options.dt;
    this.line.visible = options.isBounce;
    this.uniforms.isBFECC.value = options.BFECC;
    super.update();
  }
}

// ============================================================
// External Force Pass - Mouse Interaction (RE in OPPO)
// ============================================================
class ExternalForcePass extends SimulationPass {
  constructor(params) {
    super({
      common: params.common,
      output: params.dst
    });
    this.simProps = params;
    this.init(params);
  }

  init(params) {
    super.init();

    const geometry = new THREE.PlaneGeometry(1, 1);
    const material = new THREE.RawShaderMaterial({
      vertexShader: mouseVertexShader,
      fragmentShader: forceFragmentShader,
      blending: THREE.AdditiveBlending,
      uniforms: {
        px: { value: params.cellScale },
        force: { value: new THREE.Vector2(0, 0) },
        center: { value: new THREE.Vector2(0, 0) },
        scale: { value: new THREE.Vector2(params.cursor_size, params.cursor_size) }
      }
    });

    this.mouse = new THREE.Mesh(geometry, material);
    this.scene.add(this.mouse);
  }

  update(params) {
    let forceX = this.simProps.mouse.diff.x / 2 * params.mouse_force;
    let forceY = this.simProps.mouse.diff.y / 2 * params.mouse_force;

    const offsetX = params.cursor_size * params.cellScale.x;
    const offsetY = params.cursor_size * params.cellScale.y;

    let centerX = Math.min(Math.max(this.simProps.mouse.coords.x, -1 + offsetX + params.cellScale.x * 2), 1 - offsetX - params.cellScale.x * 2);
    let centerY = Math.min(Math.max(this.simProps.mouse.coords.y, -1 + offsetY + params.cellScale.y * 2), 1 - offsetY - params.cellScale.y * 2);

    const uniforms = this.mouse.material.uniforms;
    uniforms.force.value.set(forceX, forceY);
    uniforms.center.value.set(centerX, centerY);
    uniforms.scale.value.set(params.cursor_size, params.cursor_size);

    super.update();
  }
}

// ============================================================
// Circular Motion Pass - Auto Animation (BE in OPPO)
// ============================================================
class CircularMotionPass extends SimulationPass {
  constructor(params) {
    super({
      common: params.common,
      output: params.dst
    });
    this.simProps = params;
    this.init(params);
  }

  init(params) {
    super.init();

    const geometry = new THREE.PlaneGeometry(1, 1);
    const material = new THREE.RawShaderMaterial({
      vertexShader: mouseVertexShader,
      fragmentShader: forceFragmentShader,
      blending: THREE.AdditiveBlending,
      uniforms: {
        px: { value: params.cellScale },
        force: { value: new THREE.Vector2(0, 0) },
        center: { value: new THREE.Vector2(0, 0) },
        scale: { value: new THREE.Vector2(params.cursor_size, params.cursor_size) }
      }
    });

    this.mouse = new THREE.Mesh(geometry, material);
    this.scene.add(this.mouse);

    // Initial values - start with force enabled for visible animation
    this.x = 0;
    this.y = 0;
    this.radians = 5;
    this.velocity = 0.02;
    this.forceXMult = 1;  // Start at 1 for immediate visibility
    this.forceYMult = 1;
  }

  update(params) {
    // Force multiplier logic (exactly as OPPO)
    if (this.simProps.mouse.diff.x > 0) {
      this.forceXMult -= 0.02;
    } else {
      this.forceXMult += 0.002;
    }
    this.forceXMult = this.forceXMult > 1 ? 1 : this.forceXMult < 0 ? 0 : this.forceXMult;

    if (this.simProps.mouse.diff.y > 0) {
      this.forceYMult -= 0.02;
    } else {
      this.forceYMult += 0.002;
    }
    this.forceYMult = this.forceYMult > 1 ? 1 : this.forceYMult < 0 ? 0 : this.forceYMult;

    const uniforms = this.mouse.material.uniforms;

    // Circular motion (exactly as OPPO)
    this.radians += this.velocity;
    const offset = pingpong(this.simProps.common.time * 0.01, 0.03);
    this.x = 0 + Math.cos(this.radians) * (0.1 - offset);
    this.y = 0 + Math.sin(this.radians) * (0.1 - offset);

    // Calculate force based on position and multipliers
    let forceX = this.x * 0.5 * this.forceXMult;
    let forceY = this.y * 0.5 * this.forceYMult;

    uniforms.force.value.set(forceX, forceY);
    uniforms.center.value.set(this.x, this.y * this.simProps.common.aspect);
    uniforms.scale.value.set(params.cursor_size, params.cursor_size);

    super.update();
  }
}

// ============================================================
// Divergence Pass (LE in OPPO)
// ============================================================
class DivergencePass extends SimulationPass {
  constructor(params) {
    super({
      common: params.common,
      material: {
        vertexShader: baseVertexShader,
        fragmentShader: divergenceFragmentShader,
        uniforms: {
          boundarySpace: { value: params.boundarySpace },
          velocity: { value: params.src.texture },
          px: { value: params.cellScale },
          dt: { value: params.dt }
        }
      },
      output: params.dst
    });
    this.init();
  }

  update(params) {
    this.uniforms.velocity.value = params.vel.texture;
    super.update();
  }
}

// ============================================================
// Poisson Pressure Solver Pass (FE in OPPO)
// ============================================================
class PoissonPass extends SimulationPass {
  constructor(params) {
    super({
      common: params.common,
      material: {
        vertexShader: baseVertexShader,
        fragmentShader: poissonFragmentShader,
        uniforms: {
          boundarySpace: { value: params.boundarySpace },
          pressure: { value: params.dst_.texture },
          divergence: { value: params.src.texture },
          px: { value: params.cellScale }
        }
      },
      output: params.dst,
      output0: params.dst_,
      output1: params.dst
    });
    this.init();
  }

  update(params) {
    let input, output;

    for (let i = 0; i < params.iterations; i++) {
      if (i % 2 === 0) {
        input = this.props.output0;
        output = this.props.output1;
      } else {
        input = this.props.output1;
        output = this.props.output0;
      }

      this.uniforms.pressure.value = input.texture;
      this.props.output = output;
      super.update();
    }

    return output;
  }
}

// ============================================================
// Pressure Gradient Pass (kE in OPPO)
// ============================================================
class PressurePass extends SimulationPass {
  constructor(params) {
    super({
      common: params.common,
      material: {
        vertexShader: baseVertexShader,
        fragmentShader: pressureFragmentShader,
        uniforms: {
          boundarySpace: { value: params.boundarySpace },
          pressure: { value: params.src_p.texture },
          velocity: { value: params.src_v.texture },
          px: { value: params.cellScale },
          dt: { value: params.dt }
        }
      },
      output: params.dst
    });
    this.init();
  }

  update(params) {
    this.uniforms.velocity.value = params.vel.texture;
    this.uniforms.pressure.value = params.pressure.texture;
    super.update();
  }
}

// ============================================================
// Fluid Simulation (NE in OPPO)
// ============================================================
class FluidSimulation {
  constructor(params) {
    this.props = params;
    this.fbos = {
      vel_0: null,
      vel_1: null,
      div: null,
      pressure_0: null,
      pressure_1: null
    };
    this.fboSize = new THREE.Vector2();
    this.cellScale = new THREE.Vector2();
    this.boundarySpace = new THREE.Vector2();
    this.init();
  }

  init() {
    this.calcSize();
    this.createAllFBO();
    this.createShaderPass();
  }

  calcSize() {
    const width = Math.round(FluidConfig.options.resolution * this.props.common.width);
    const height = Math.round(FluidConfig.options.resolution * this.props.common.height);
    const px = 1 / width;
    const py = 1 / height;
    this.cellScale.set(px, py);
    this.fboSize.set(width, height);
  }

  createAllFBO() {
    const isIOS = /(iPad|iPhone|iPod)/g.test(navigator.userAgent);
    const type = isIOS ? THREE.HalfFloatType : THREE.FloatType;

    for (let key in this.fbos) {
      this.fbos[key] = new THREE.WebGLRenderTarget(
        this.fboSize.x,
        this.fboSize.y,
        { type: type }
      );
    }
  }

  createShaderPass() {
    this.advection = new AdvectionPass({
      common: this.props.common,
      cellScale: this.cellScale,
      fboSize: this.fboSize,
      dt: FluidConfig.options.dt,
      src: this.fbos.vel_0,
      dst: this.fbos.vel_1
    });

    this.circularMotion = new CircularMotionPass({
      mouse: this.props.mouse,
      common: this.props.common,
      cellScale: this.cellScale,
      cursor_size: FluidConfig.options.cursor_size,
      dst: this.fbos.vel_1
    });

    if (this.props.allowCursor) {
      this.externalForce = new ExternalForcePass({
        mouse: this.props.mouse,
        common: this.props.common,
        cellScale: this.cellScale,
        cursor_size: FluidConfig.options.cursor_size,
        dst: this.fbos.vel_1
      });
    }

    this.divergence = new DivergencePass({
      common: this.props.common,
      cellScale: this.cellScale,
      boundarySpace: this.boundarySpace,
      dt: FluidConfig.options.dt,
      src: this.fbos.vel_1,
      dst: this.fbos.div
    });

    this.poisson = new PoissonPass({
      common: this.props.common,
      cellScale: this.cellScale,
      boundarySpace: this.boundarySpace,
      src: this.fbos.div,
      dst: this.fbos.pressure_1,
      dst_: this.fbos.pressure_0
    });

    this.pressure = new PressurePass({
      common: this.props.common,
      cellScale: this.cellScale,
      boundarySpace: this.boundarySpace,
      src_p: this.fbos.pressure_0,
      src_v: this.fbos.vel_1,
      dst: this.fbos.vel_0,
      dt: FluidConfig.options.dt
    });
  }

  resize() {
    this.calcSize();
    for (let key in this.fbos) {
      this.fbos[key].setSize(this.fboSize.x, this.fboSize.y);
    }
  }

  update() {
    const options = FluidConfig.options;

    if (options.isBounce) {
      this.boundarySpace.set(0, 0);
    } else {
      this.boundarySpace.copy(this.cellScale);
    }

    // Update simulation passes (same order as OPPO)
    this.advection.update(options);

    if (this.props.allowCursor) {
      this.externalForce.update({
        cursor_size: options.cursor_size,
        mouse_force: options.mouse_force,
        cellScale: this.cellScale
      });
    }

    this.circularMotion.update({
      cursor_size: options.cursor_size,
      mouse_force: options.mouse_force,
      cellScale: this.cellScale
    });

    let vel = this.fbos.vel_1;
    this.divergence.update({ vel: vel });

    const pressure = this.poisson.update({
      iterations: options.iterations_poisson
    });

    this.pressure.update({ vel: vel, pressure: pressure });
  }
}

// ============================================================
// Common - Renderer & Shared State (AE in OPPO)
// ============================================================
class Common {
  constructor(params) {
    this.props = params;
    const rect = this.props.wrapper.getBoundingClientRect();
    this.left = rect.left;
    this.top = rect.top;
    this.width = rect.width;
    this.height = rect.height;
    this.aspect = this.width / this.height;
    this.time = 0;
    this.delta = 0;
    this.init();
  }

  init() {
    this.pixelRatio = window.devicePixelRatio;

    this.renderer = new THREE.WebGLRenderer({
      powerPreference: 'high-performance',
      antialias: false,
      stencil: false,
      depth: false
    });

    this.renderer.autoClear = false;
    this.renderer.setSize(this.width, this.height);
    this.renderer.setClearColor(0x000000);
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));

    this.updateViewport();

    this.clock = new THREE.Clock();
    this.clock.start();
  }

  resize() {
    const rect = this.props.wrapper.getBoundingClientRect();
    this.left = rect.left;
    this.top = rect.top;
    this.width = rect.width;
    this.height = rect.height;
    this.aspect = this.width / this.height;

    if (this.renderer) {
      this.renderer.setSize(this.width, this.height);
      this.updateViewport();
    }
  }

  updateViewport() {
    this.offWidth = this.width * 0.06;
    this.offHeight = this.height * 0.06;
    this.renderer.setViewport(
      -this.offWidth,
      -this.offHeight,
      this.width + 2 * this.offWidth,
      this.height + 2 * this.offHeight
    );
  }

  update() {
    this.delta = this.clock.getDelta();
    this.time += this.delta;
    const rect = this.props.wrapper.getBoundingClientRect();
    this.left = rect.left;
    this.top = rect.top;
  }
}

// ============================================================
// Mouse Tracker (VE in OPPO)
// ============================================================
class MouseTracker {
  constructor(params) {
    this.props = params;
    this.mouseMoved = false;
    this.coords = new THREE.Vector2();
    this.coords_old = new THREE.Vector2();
    this.diff = new THREE.Vector2();
    this.timer = null;
    this.init();
  }

  init() {
    document.body.addEventListener('mousemove', this.onMouseMove.bind(this), false);
    document.body.addEventListener('touchstart', this.onTouchMove.bind(this), false);
    document.body.addEventListener('touchmove', this.onTouchMove.bind(this), false);
  }

  setCoords(x, y) {
    if (this.timer) clearTimeout(this.timer);
    this.coords.set(x, y);
    this.mouseMoved = true;
    this.timer = setTimeout(() => {
      this.mouseMoved = false;
    }, 100);
  }

  onTouchMove(e) {
    const touch = e.touches[0];
    this.onMove(touch.clientX, touch.clientY);
  }

  onMouseMove(e) {
    this.onMove(e.x, e.y);
  }

  onMove(x, y) {
    const normalizedX = ((x - this.props.common.left) / this.props.common.width) * 2 - 1;
    const normalizedY = -((y - this.props.common.top) / this.props.common.height) * 2 + 1;
    this.setCoords(normalizedX, normalizedY);
  }

  update() {
    this.diff.subVectors(this.coords, this.coords_old);
    this.coords_old.copy(this.coords);

    if (this.coords_old.x === 0 && this.coords_old.y === 0) {
      this.diff.set(0, 0);
    }
  }
}

// ============================================================
// Output - Rendering & Post-processing (zE in OPPO)
// ============================================================
class Output {
  constructor(params) {
    this.common = params.common;
    this.mouse = params.mouse;
    this.allowCursor = params.allowCursor;
    this.init();
  }

  init() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // Create simulation
    this.simulation = new FluidSimulation({
      common: this.common,
      mouse: this.mouse,
      allowCursor: this.allowCursor
    });

    // Output plane with velocity visualization
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.RawShaderMaterial({
      vertexShader: baseVertexShader,
      fragmentShader: outputFragmentShader,
      uniforms: {
        boundarySpace: { value: new THREE.Vector2(0, 0) },
        px: { value: new THREE.Vector2(1, 1) },
        velocity: { value: this.simulation.fbos.vel_0.texture },
        colorScale: { value: 1.0 }
      }
    });

    this.output = new THREE.Mesh(geometry, material);
    this.scene.add(this.output);

    // Render targets for post-processing
    this.renderTarget1 = new THREE.WebGLRenderTarget(
      this.common.width,
      this.common.height,
      { type: THREE.HalfFloatType }
    );
    this.renderTarget2 = new THREE.WebGLRenderTarget(
      this.common.width,
      this.common.height,
      { type: THREE.HalfFloatType }
    );

    // Post-processing
    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // Blur pass material
    this.blurMaterial = new THREE.RawShaderMaterial({
      vertexShader: passThroughVertexShader,
      fragmentShader: blurFragmentShader,
      uniforms: {
        tDiffuse: { value: null },
        resolution: { value: new THREE.Vector2(this.common.width, this.common.height) },
        blurSize: { value: FluidConfig.options.blur_scale },
        blurDirection: { value: FluidConfig.options.blur_direction },
        blurQuality: { value: FluidConfig.options.blur_quality }
      }
    });

    // Film grain material
    this.grainMaterial = new THREE.RawShaderMaterial({
      vertexShader: passThroughVertexShader,
      fragmentShader: filmGrainFragmentShader,
      uniforms: {
        tDiffuse: { value: null },
        intensity: { value: FluidConfig.options.film_grain },
        time: { value: 0 }
      }
    });

    this.postQuad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      this.blurMaterial
    );
    this.postScene.add(this.postQuad);
  }

  resize() {
    this.simulation.resize();
    this.renderTarget1.setSize(this.common.width, this.common.height);
    this.renderTarget2.setSize(this.common.width, this.common.height);
    this.blurMaterial.uniforms.resolution.value.set(this.common.width, this.common.height);
  }

  update() {
    // Update simulation
    this.simulation.update();

    // Update output texture
    this.output.material.uniforms.velocity.value = this.simulation.fbos.vel_0.texture;

    // Reset viewport for post-processing
    this.common.renderer.setViewport(0, 0, this.common.width, this.common.height);

    // Render fluid to target
    this.common.renderer.setRenderTarget(this.renderTarget1);
    this.common.renderer.render(this.scene, this.camera);

    // Blur pass
    this.blurMaterial.uniforms.tDiffuse.value = this.renderTarget1.texture;
    this.blurMaterial.uniforms.blurSize.value = FluidConfig.options.blur_scale;
    this.postQuad.material = this.blurMaterial;
    this.common.renderer.setRenderTarget(this.renderTarget2);
    this.common.renderer.render(this.postScene, this.postCamera);

    // Film grain pass (to screen)
    this.grainMaterial.uniforms.tDiffuse.value = this.renderTarget2.texture;
    this.grainMaterial.uniforms.intensity.value = FluidConfig.options.film_grain;
    this.grainMaterial.uniforms.time.value = this.common.time;
    this.postQuad.material = this.grainMaterial;
    this.common.renderer.setRenderTarget(null);
    this.common.renderer.render(this.postScene, this.postCamera);

    // Restore viewport for simulation
    this.common.updateViewport();
  }
}

// ============================================================
// Main Application (GE in OPPO)
// ============================================================
class FluidApp {
  constructor(params) {
    this.$wrapper = params.$wrapper;
    this.allowCursor = params.allowCursor;

    this.common = new Common({ wrapper: this.$wrapper });
    this.mouse = new MouseTracker({ common: this.common });

    this.init();
    window.addEventListener('resize', this.resize.bind(this));
  }

  get options() {
    return FluidConfig.options;
  }

  init() {
    this.$wrapper.appendChild(this.common.renderer.domElement);
    this.output = new Output({
      common: this.common,
      mouse: this.mouse,
      allowCursor: this.allowCursor
    });
  }

  resize() {
    this.common.resize();
    this.output.resize();
  }

  render() {
    this.mouse.update();
    this.common.update();
    this.output.update();
  }

  loop() {
    this.render();
    requestAnimationFrame(this.loop.bind(this));
  }
}

// ============================================================
// Auto-initialize (WE in OPPO)
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  const elements = document.querySelectorAll('[ani-fluid]');

  elements.forEach(element => {
    try {
      const app = new FluidApp({
        $wrapper: element,
        allowCursor: true
      });

      // Expose for external control
      window.fluidApp = app;

      app.loop();
      console.log('Fluid simulation started');
    } catch (e) {
      console.error('Fluid error:', e);
    }
  });
});
