import { SimulationPass } from './SimulationPass.js';
import { baseVertexShader, divergenceFragmentShader } from '../shaders/index.js';

/**
 * Divergence Pass
 * Calculates the divergence of the velocity field
 */
export class DivergencePass extends SimulationPass {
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
