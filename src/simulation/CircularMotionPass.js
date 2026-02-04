import { SimulationPass } from './SimulationPass.js';
import { mouseVertexShader, forceFragmentShader } from '../shaders/index.js';
import { pingpong } from '../utils/pingpong.js';

/**
 * Circular Motion Pass
 * Creates automatic circular animation for the fluid
 */
export class CircularMotionPass extends SimulationPass {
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
    // Force multiplier logic - reduces when mouse moves, increases when idle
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

    // Circular motion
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
