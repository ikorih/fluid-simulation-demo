import { FluidConfig } from '../config.js';
import { FluidSimulation } from '../simulation/FluidSimulation.js';
import {
  baseVertexShader,
  outputFragmentShader,
  passThroughVertexShader,
  blurFragmentShader,
  filmGrainFragmentShader
} from '../shaders/index.js';

/**
 * Output - Rendering & Post-processing
 * Handles final rendering with blur and film grain effects
 */
export class Output {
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
        blurSize: { value: FluidConfig.blur_scale },
        blurDirection: { value: FluidConfig.blur_direction },
        blurQuality: { value: FluidConfig.blur_quality }
      }
    });

    // Film grain material
    this.grainMaterial = new THREE.RawShaderMaterial({
      vertexShader: passThroughVertexShader,
      fragmentShader: filmGrainFragmentShader,
      uniforms: {
        tDiffuse: { value: null },
        intensity: { value: FluidConfig.film_grain },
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
    this.blurMaterial.uniforms.blurSize.value = FluidConfig.blur_scale;
    this.postQuad.material = this.blurMaterial;
    this.common.renderer.setRenderTarget(this.renderTarget2);
    this.common.renderer.render(this.postScene, this.postCamera);

    // Film grain pass (to screen)
    this.grainMaterial.uniforms.tDiffuse.value = this.renderTarget2.texture;
    this.grainMaterial.uniforms.intensity.value = FluidConfig.film_grain;
    this.grainMaterial.uniforms.time.value = this.common.time;
    this.postQuad.material = this.grainMaterial;
    this.common.renderer.setRenderTarget(null);
    this.common.renderer.render(this.postScene, this.postCamera);

    // Restore viewport for simulation
    this.common.updateViewport();
  }
}
