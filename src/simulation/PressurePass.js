import { SimulationPass } from './SimulationPass.js';
import { baseVertexShader, pressureFragmentShader } from '../shaders/index.js';

/**
 * Pressure Gradient Pass
 * Subtracts pressure gradient from velocity to make it divergence-free
 */
export class PressurePass extends SimulationPass {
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
