import { SimulationPass } from './SimulationPass.js';
import { mouseVertexShader, forceFragmentShader } from '../shaders/index.js';
import { CircularMotion } from '../variations/motionPatterns.js';

/**
 * Motion Pass
 * Configurable motion animation for the fluid
 * Supports different motion patterns
 */
export class MotionPass extends SimulationPass {
  constructor(params) {
    super({
      common: params.common,
      output: params.dst
    });
    this.simProps = params;

    // Create motion pattern instance
    const PatternClass = params.pattern || CircularMotion;
    this.pattern = new PatternClass();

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

    // Force multipliers for smooth transition with mouse interaction
    this.forceXMult = 1;
    this.forceYMult = 1;
  }

  /**
   * Change the motion pattern
   */
  setPattern(PatternClass) {
    this.pattern = new PatternClass();
  }

  update(params) {
    // Reduce motion force when mouse is active
    if (this.simProps.mouse.diff.x > 0) {
      this.forceXMult -= 0.02;
    } else {
      this.forceXMult += 0.002;
    }
    this.forceXMult = Math.max(0, Math.min(1, this.forceXMult));

    if (this.simProps.mouse.diff.y > 0) {
      this.forceYMult -= 0.02;
    } else {
      this.forceYMult += 0.002;
    }
    this.forceYMult = Math.max(0, Math.min(1, this.forceYMult));

    // Get motion from pattern
    const motion = this.pattern.update(
      this.simProps.common.time,
      this.simProps.common.aspect,
      this.simProps.mouse.diff
    );

    const uniforms = this.mouse.material.uniforms;

    // Apply force with multipliers
    uniforms.force.value.set(
      motion.forceX * this.forceXMult,
      motion.forceY * this.forceYMult
    );
    uniforms.center.value.set(motion.x, motion.y);
    uniforms.scale.value.set(params.cursor_size, params.cursor_size);

    super.update();
  }
}
