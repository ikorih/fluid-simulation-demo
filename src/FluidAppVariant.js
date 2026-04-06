import { FluidConfig } from './config.js';
import { Common } from './core/Common.js';
import { MouseTracker } from './core/MouseTracker.js';
import { baseVertexShader, passThroughVertexShader, blurFragmentShader, filmGrainFragmentShader } from './shaders/index.js';
import { ColorSchemes } from './variations/colorSchemes.js';
import { MotionPatterns } from './variations/motionPatterns.js';
import { AdvectionPass } from './simulation/AdvectionPass.js';
import { ExternalForcePass } from './simulation/ExternalForcePass.js';
import { MotionPass } from './simulation/MotionPass.js';
import { DivergencePass } from './simulation/DivergencePass.js';
import { PoissonPass } from './simulation/PoissonPass.js';
import { PressurePass } from './simulation/PressurePass.js';

/**
 * Fluid Application with Variations Support
 * Allows configuration of color schemes and motion patterns
 */
export class FluidAppVariant {
  constructor(params) {
    this.$wrapper = params.$wrapper;
    this.allowCursor = params.allowCursor ?? true;

    // Variation settings
    this.colorScheme = params.colorScheme || 'ocean';
    this.motionPattern = params.motionPattern || 'circular';

    // Create local config copy for this instance
    this.config = { ...FluidConfig };
    if (params.config) {
      Object.assign(this.config, params.config);
    }

    this.common = new Common({ wrapper: this.$wrapper });
    this.mouse = new MouseTracker({ common: this.common });

    this.init();
    this._resizeHandler = this.resize.bind(this);
    window.addEventListener('resize', this._resizeHandler);
  }

  init() {
    this.$wrapper.appendChild(this.common.renderer.domElement);
    this.initSimulation();
    this.initOutput();
  }

  initSimulation() {
    // Calculate sizes
    const width = Math.round(this.config.resolution * this.common.width);
    const height = Math.round(this.config.resolution * this.common.height);
    this.fboSize = new THREE.Vector2(width, height);
    this.cellScale = new THREE.Vector2(1 / width, 1 / height);
    this.boundarySpace = new THREE.Vector2();

    // Create FBOs
    const isIOS = /(iPad|iPhone|iPod)/g.test(navigator.userAgent);
    const type = isIOS ? THREE.HalfFloatType : THREE.FloatType;

    this.fbos = {
      vel_0: new THREE.WebGLRenderTarget(width, height, { type }),
      vel_1: new THREE.WebGLRenderTarget(width, height, { type }),
      div: new THREE.WebGLRenderTarget(width, height, { type }),
      pressure_0: new THREE.WebGLRenderTarget(width, height, { type }),
      pressure_1: new THREE.WebGLRenderTarget(width, height, { type })
    };

    // Create simulation passes
    this.advection = new AdvectionPass({
      common: this.common,
      cellScale: this.cellScale,
      fboSize: this.fboSize,
      dt: this.config.dt,
      src: this.fbos.vel_0,
      dst: this.fbos.vel_1
    });

    // Use configurable motion pattern
    const PatternClass = MotionPatterns[this.motionPattern] || MotionPatterns.circular;
    this.motion = new MotionPass({
      mouse: this.mouse,
      common: this.common,
      cellScale: this.cellScale,
      cursor_size: this.config.cursor_size,
      dst: this.fbos.vel_1,
      pattern: PatternClass
    });

    if (this.allowCursor) {
      this.externalForce = new ExternalForcePass({
        mouse: this.mouse,
        common: this.common,
        cellScale: this.cellScale,
        cursor_size: this.config.cursor_size,
        dst: this.fbos.vel_1
      });
    }

    this.divergence = new DivergencePass({
      common: this.common,
      cellScale: this.cellScale,
      boundarySpace: this.boundarySpace,
      dt: this.config.dt,
      src: this.fbos.vel_1,
      dst: this.fbos.div
    });

    this.poisson = new PoissonPass({
      common: this.common,
      cellScale: this.cellScale,
      boundarySpace: this.boundarySpace,
      src: this.fbos.div,
      dst: this.fbos.pressure_1,
      dst_: this.fbos.pressure_0
    });

    this.pressure = new PressurePass({
      common: this.common,
      cellScale: this.cellScale,
      boundarySpace: this.boundarySpace,
      src_p: this.fbos.pressure_0,
      src_v: this.fbos.vel_1,
      dst: this.fbos.vel_0,
      dt: this.config.dt
    });
  }

  initOutput() {
    this.outputScene = new THREE.Scene();
    this.outputCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // Get color scheme shader
    const colorShader = ColorSchemes[this.colorScheme] || ColorSchemes.ocean;

    // Output plane
    const geometry = new THREE.PlaneGeometry(2, 2);
    this.outputMaterial = new THREE.RawShaderMaterial({
      vertexShader: baseVertexShader,
      fragmentShader: colorShader,
      uniforms: {
        boundarySpace: { value: new THREE.Vector2(0, 0) },
        px: { value: new THREE.Vector2(1, 1) },
        velocity: { value: this.fbos.vel_0.texture },
        colorScale: { value: 1.0 }
      }
    });

    this.outputMesh = new THREE.Mesh(geometry, this.outputMaterial);
    this.outputScene.add(this.outputMesh);

    // Post-processing render targets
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

    // Post-processing scene
    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // Blur material
    this.blurMaterial = new THREE.RawShaderMaterial({
      vertexShader: passThroughVertexShader,
      fragmentShader: blurFragmentShader,
      uniforms: {
        tDiffuse: { value: null },
        resolution: { value: new THREE.Vector2(this.common.width, this.common.height) },
        blurSize: { value: this.config.blur_scale },
        blurDirection: { value: this.config.blur_direction },
        blurQuality: { value: this.config.blur_quality }
      }
    });

    // Film grain material
    this.grainMaterial = new THREE.RawShaderMaterial({
      vertexShader: passThroughVertexShader,
      fragmentShader: filmGrainFragmentShader,
      uniforms: {
        tDiffuse: { value: null },
        intensity: { value: this.config.film_grain },
        time: { value: 0 }
      }
    });

    this.postQuad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      this.blurMaterial
    );
    this.postScene.add(this.postQuad);
  }

  /**
   * Change the color scheme
   */
  setColorScheme(scheme) {
    this.colorScheme = scheme;
    const colorShader = ColorSchemes[scheme] || ColorSchemes.ocean;

    this.outputMaterial = new THREE.RawShaderMaterial({
      vertexShader: baseVertexShader,
      fragmentShader: colorShader,
      uniforms: {
        boundarySpace: { value: new THREE.Vector2(0, 0) },
        px: { value: new THREE.Vector2(1, 1) },
        velocity: { value: this.fbos.vel_0.texture },
        colorScale: { value: 1.0 }
      }
    });
    this.outputMesh.material = this.outputMaterial;
  }

  /**
   * Change the motion pattern
   */
  setMotionPattern(pattern) {
    this.motionPattern = pattern;
    const PatternClass = MotionPatterns[pattern] || MotionPatterns.circular;
    this.motion.setPattern(PatternClass);
  }

  resize() {
    const prevWidth = this.common.width;
    const prevHeight = this.common.height;
    this.common.resize();
    const dw = Math.abs(this.common.width - prevWidth);
    const dh = Math.abs(this.common.height - prevHeight);
    // Skip FBO recreation when only the iOS address bar changes height
    if (dw === 0 && dh <= 150) return;

    // Resize FBOs
    const width = Math.round(this.config.resolution * this.common.width);
    const height = Math.round(this.config.resolution * this.common.height);
    this.fboSize.set(width, height);
    this.cellScale.set(1 / width, 1 / height);

    for (let key in this.fbos) {
      this.fbos[key].setSize(width, height);
    }

    // Resize render targets
    this.renderTarget1.setSize(this.common.width, this.common.height);
    this.renderTarget2.setSize(this.common.width, this.common.height);
    this.blurMaterial.uniforms.resolution.value.set(this.common.width, this.common.height);
  }

  updateSimulation() {
    if (this.config.isBounce) {
      this.boundarySpace.set(0, 0);
    } else {
      this.boundarySpace.copy(this.cellScale);
    }

    this.advection.update(this.config);

    if (this.allowCursor) {
      this.externalForce.update({
        cursor_size: this.config.cursor_size,
        mouse_force: this.config.mouse_force,
        cellScale: this.cellScale
      });
    }

    this.motion.update({
      cursor_size: this.config.cursor_size,
      mouse_force: this.config.mouse_force,
      cellScale: this.cellScale
    });

    const vel = this.fbos.vel_1;
    this.divergence.update({ vel });

    const pressure = this.poisson.update({
      iterations: this.config.iterations_poisson
    });

    this.pressure.update({ vel, pressure });
  }

  render() {
    this.mouse.update();
    this.common.update();

    // Update simulation
    this.updateSimulation();

    // Update output texture
    this.outputMaterial.uniforms.velocity.value = this.fbos.vel_0.texture;

    // Reset viewport for post-processing
    this.common.renderer.setViewport(0, 0, this.common.width, this.common.height);

    // Render fluid to target
    this.common.renderer.setRenderTarget(this.renderTarget1);
    this.common.renderer.render(this.outputScene, this.outputCamera);

    // Blur pass
    this.blurMaterial.uniforms.tDiffuse.value = this.renderTarget1.texture;
    this.blurMaterial.uniforms.blurSize.value = this.config.blur_scale;
    this.postQuad.material = this.blurMaterial;
    this.common.renderer.setRenderTarget(this.renderTarget2);
    this.common.renderer.render(this.postScene, this.postCamera);

    // Film grain pass (to screen)
    this.grainMaterial.uniforms.tDiffuse.value = this.renderTarget2.texture;
    this.grainMaterial.uniforms.intensity.value = this.config.film_grain;
    this.grainMaterial.uniforms.time.value = this.common.time;
    this.postQuad.material = this.grainMaterial;
    this.common.renderer.setRenderTarget(null);
    this.common.renderer.render(this.postScene, this.postCamera);

    // Restore viewport for simulation
    this.common.updateViewport();
  }

  loop() {
    this.render();
    this._animationId = requestAnimationFrame(this.loop.bind(this));
  }

  start() {
    this.loop();
    return this;
  }

  stop() {
    if (this._animationId) {
      cancelAnimationFrame(this._animationId);
      this._animationId = null;
    }
    return this;
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this._resizeHandler);

    if (this.common.renderer) {
      this.common.renderer.dispose();
      this.$wrapper.removeChild(this.common.renderer.domElement);
    }
  }
}
