import { SimulationPass } from './SimulationPass.js';
import { mouseVertexShader, forceFragmentShader } from '../shaders/index.js';

/**
 * External Force Pass
 * Applies mouse interaction forces to the velocity field
 */
export class ExternalForcePass extends SimulationPass {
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
